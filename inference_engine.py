"""
Inference Engine — Forward Chaining

This module implements a data-driven forward chaining inference algorithm
for the expert system. Starting from an initial set of known facts (derived
from user answers), it repeatedly scans the entire rule base to find rules
whose premises are fully satisfied by the current fact set. When such a rule
is found, it "fires": its conclusion is added to the known facts. Newly added
facts may enable additional rules in subsequent iterations. The process repeats
until a fixed point is reached — no new facts can be derived.

Algorithm (pseudocode):
    facts ← initial_facts
    REPEAT
        new_fact_added ← false
        FOR each rule R in rules (not yet fired)
            IF every premise of R ∈ facts THEN
                fire R
                facts ← facts ∪ { R.conclusion }
                new_fact_added ← true
    UNTIL new_fact_added = false
"""


def _check_premises(premises, facts):
    """Return True if every premise in the list is present in the fact set."""
    return all(premise in facts for premise in premises)


def forward_chaining(initial_facts, rules):
    """
    Execute the forward chaining inference algorithm.

    Parameters
    ----------
    initial_facts : list[str]
        Fact strings derived from user input (e.g. "engine_slow_crank").
    rules : list[dict]
        Rule definitions from the knowledge base. Each rule must have at
        minimum the keys: "id", "premises", "conclusion".

    Returns
    -------
    dict
        initial_facts      — the original facts from user input
        final_facts        — all facts after inference (initial + inferred)
        triggered_rules    — list of rule dicts that fired, in firing order
        diagnoses          — subset of triggered_rules with category "diagnosis"
        inferred_facts     — facts added during inference (not in initial set)
        explanations       — list of explanation strings from diagnosis rules
        recommendations    — list of recommendation strings from diagnosis rules
        iterations         — number of inference loop passes performed
    """
    # Working set of known facts
    facts = set(initial_facts)

    # Track which rules have already fired (by id) and their firing order
    triggered_rules = []
    triggered_ids = set()

    iterations = 0

    # Main inference loop — repeat until no new facts can be inferred
    changed = True
    while changed:
        changed = False
        iterations += 1

        for rule in rules:
            rule_id = rule["id"]

            # A rule fires at most once
            if rule_id in triggered_ids:
                continue

            # Check if ALL premises are present in the current fact set
            if not _check_premises(rule["premises"], facts):
                continue

            # --- Rule fires ---
            conclusion = rule["conclusion"]

            # Add conclusion to facts; mark as changed if it is genuinely new
            if conclusion not in facts:
                facts.add(conclusion)
                changed = True

            # Record this rule as triggered
            triggered_rules.append(rule)
            triggered_ids.add(rule_id)

    # Separate diagnosis-level rules from intermediate inferences
    diagnoses = [
        r for r in triggered_rules if r.get("category") == "diagnosis"
    ]

    # Collect explanation and recommendation texts from diagnosis rules
    explanations = [
        r["explanation"] for r in diagnoses if r.get("explanation")
    ]
    recommendations = [
        r["recommendation"] for r in diagnoses if r.get("recommendation")
    ]

    # Facts that were inferred (not part of the original user input)
    inferred_facts = list(facts - set(initial_facts))

    return {
        "initial_facts": list(initial_facts),
        "final_facts": list(facts),
        "triggered_rules": triggered_rules,
        "diagnoses": diagnoses,
        "inferred_facts": inferred_facts,
        "explanations": explanations,
        "recommendations": recommendations,
        "iterations": iterations,
    }
