"""
Flask Application — Expert System for Preliminary Car Service Diagnosis

This is the main web application entry point. It loads the knowledge base,
serves the dynamic questionnaire, processes user answers, runs the forward
chaining inference engine, and displays the results.
"""

import json
import os
from flask import Flask, render_template, request

from inference_engine import forward_chaining

app = Flask(__name__)

# Path to the knowledge base file
KB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "knowledge_base.json")


def load_knowledge_base():
    """Load and return the knowledge base from the JSON file."""
    with open(KB_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def build_fact_label_map(knowledge_base):
    """
    Build a mapping from fact value strings to human-readable labels.
    Includes both question option values and rule conclusion values.
    """
    labels = {}

    # Map question option values to their labels
    for question in knowledge_base["questions"]:
        for option in question["options"]:
            labels[option["value"]] = option["label"]

    # Map rule conclusions to their conclusion labels
    for rule in knowledge_base["rules"]:
        if rule.get("conclusion_label"):
            labels[rule["conclusion"]] = rule["conclusion_label"]

    return labels


@app.route("/")
def index():
    """Render the main questionnaire page with questions from the knowledge base."""
    kb = load_knowledge_base()
    return render_template("index.html", questions=kb["questions"])


@app.route("/diagnose", methods=["POST"])
def diagnose():
    """
    Process the submitted questionnaire:
    1. Collect selected answers from the form
    2. Transform them into initial facts
    3. Run the forward chaining inference engine
    4. Render the results page
    """
    kb = load_knowledge_base()

    # Collect initial facts from submitted form data
    initial_facts = []
    for question in kb["questions"]:
        qid = question["id"]

        if question["type"] == "checkbox":
            # Checkboxes can have multiple selected values
            values = request.form.getlist(qid)
            for v in values:
                # Skip "none" sentinel values — they carry no diagnostic meaning
                if v and not v.endswith("_none"):
                    initial_facts.append(v)
        else:
            # Radio buttons and selects have a single value
            value = request.form.get(qid)
            if value:
                initial_facts.append(value)

    # Run the forward chaining inference engine
    result = forward_chaining(initial_facts, kb["rules"])

    # Build a mapping of fact values to human-readable labels
    fact_labels = build_fact_label_map(kb)

    return render_template("result.html", result=result, fact_labels=fact_labels)


if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
