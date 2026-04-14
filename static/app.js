/**
 * Client-side logic for the expert system questionnaire.
 *
 * Handles:
 * - Mutual exclusivity for "None" checkbox options
 * - Form validation before submission
 * - Live progress tracking
 * - Visual feedback on answered questions
 */

document.addEventListener("DOMContentLoaded", function () {

    var form = document.getElementById("diagnosis-form");
    if (!form) return;

    var questionCards = form.querySelectorAll(".question-card");
    var totalQuestions = questionCards.length;
    var progressBar = document.getElementById("progress-bar");
    var progressText = document.getElementById("progress-text");

    // ---------------------------------------------------------------
    // 1. Progress tracking & answered state
    // ---------------------------------------------------------------
    function updateProgress() {
        var answered = 0;
        questionCards.forEach(function (card) {
            var qid = card.getAttribute("data-question-id");

            var radios = card.querySelectorAll('input[type="radio"][name="' + qid + '"]');
            if (radios.length > 0) {
                if (Array.from(radios).some(function (r) { return r.checked; })) {
                    answered++;
                    card.classList.add("answered");
                } else {
                    card.classList.remove("answered");
                }
                return;
            }

            var checkboxes = card.querySelectorAll('input[type="checkbox"][name="' + qid + '"]');
            if (checkboxes.length > 0) {
                if (Array.from(checkboxes).some(function (c) { return c.checked; })) {
                    answered++;
                    card.classList.add("answered");
                } else {
                    card.classList.remove("answered");
                }
                return;
            }

            var select = card.querySelector('select[name="' + qid + '"]');
            if (select && select.value) {
                answered++;
                card.classList.add("answered");
            } else if (select) {
                card.classList.remove("answered");
            }
        });

        var pct = totalQuestions > 0 ? Math.round((answered / totalQuestions) * 100) : 0;
        if (progressBar) progressBar.style.width = pct + "%";
        if (progressText) progressText.textContent = answered + " of " + totalQuestions + " answered";
    }

    // ---------------------------------------------------------------
    // 2. Checkbox mutual exclusivity: "None" vs. other options
    // ---------------------------------------------------------------
    var checkboxGroups = form.querySelectorAll(".checkbox-group");

    checkboxGroups.forEach(function (group) {
        var checkboxes = group.querySelectorAll('input[type="checkbox"]');
        var noneCheckbox = group.querySelector('input[data-is-none="true"]');

        if (!noneCheckbox) return;

        checkboxes.forEach(function (cb) {
            cb.addEventListener("change", function () {
                if (cb === noneCheckbox && cb.checked) {
                    checkboxes.forEach(function (other) {
                        if (other !== noneCheckbox) other.checked = false;
                    });
                } else if (cb !== noneCheckbox && cb.checked) {
                    noneCheckbox.checked = false;
                }
                updateProgress();
            });
        });
    });

    // ---------------------------------------------------------------
    // 3. Listen for all input changes
    // ---------------------------------------------------------------
    var allInputs = form.querySelectorAll("input, select");
    allInputs.forEach(function (input) {
        input.addEventListener("change", function () {
            // Clear validation error on interaction
            var card = input.closest(".question-card");
            if (card) card.classList.remove("validation-error");

            updateProgress();
        });
    });

    // ---------------------------------------------------------------
    // 4. Form validation
    // ---------------------------------------------------------------
    form.addEventListener("submit", function (e) {
        var valid = true;

        questionCards.forEach(function (card) {
            var isRequired = card.getAttribute("data-required") === "true";
            card.classList.remove("validation-error");

            if (!isRequired) return;

            var qid = card.getAttribute("data-question-id");

            var radios = card.querySelectorAll('input[type="radio"][name="' + qid + '"]');
            if (radios.length > 0) {
                if (!Array.from(radios).some(function (r) { return r.checked; })) {
                    card.classList.add("validation-error");
                    valid = false;
                }
                return;
            }

            var select = card.querySelector('select[name="' + qid + '"]');
            if (select && !select.value) {
                card.classList.add("validation-error");
                valid = false;
            }
        });

        if (!valid) {
            e.preventDefault();
            var firstError = form.querySelector(".validation-error");
            if (firstError) {
                firstError.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        }
    });

    // ---------------------------------------------------------------
    // 5. Reset handler
    // ---------------------------------------------------------------
    form.addEventListener("reset", function () {
        setTimeout(function () {
            questionCards.forEach(function (card) {
                card.classList.remove("answered", "validation-error");
            });
            updateProgress();
        }, 10);
    });

    // Initial state
    updateProgress(   });
    });

    // ---------------------------------------------------------------
    // 4. Form validation
    // ---------------------------------------------------------------
    form.addEventListener("submit", function (e) {
        var valid = true;

        questionCards.forEach(function (card) {
            var isRequired = card.getAttribute("data-required") === "true";
            card.classList.remove("validation-error");

            if (!isRequired) return;

            var qid = card.getAttribute("data-question-id");

            var radios = card.querySelectorAll('input[type="radio"][name="' + qid + '"]');
            if (radios.length > 0) {
                if (!Array.from(radios).some(function (r) { return r.checked; })) {
                    card.classList.add("validation-error");
                    valid = false;
                }
                return;
            }

            var select = card.querySelector('select[name="' + qid + '"]');
            if (select && !select.value) {
                card.classList.add("validation-error");
                valid = false;
            }
        });

        if (!valid) {
            e.preventDefault();
            var firstError = form.querySelector(".validation-error");
            if (firstError) {
                firstError.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        }
    });

    // ---------------------------------------------------------------
    // 5. Reset handler
    // ---------------------------------------------------------------
    form.addEventListener("reset", function () {
        setTimeout(function () {
            questionCards.forEach(function (card) {
                card.classList.remove("answered", "validation-error");
            });
            updateProgress();
        }, 10);
    });

    // Initial state
    updateProgress();
});
