"use strict";

(() => {
    const DATA_FILES = [
        "data/information_and_ideas_questions.json",
        "data/craft_and_structure_questions.json",
        "data/expression_of_ideas_questions.json",
        "data/standard_conventions.json"
    ];
    const PACE_SECONDS = {
        relaxed: 60,
        standard: 45,
        blitz: 30
    };
    const LETTERS = ["A", "B", "C", "D"];
    const BASE_POINTS = 100;
    const POINTS_PER_SECOND_LEFT = 4;
    const STREAK_BONUS_STEP = 25;
    const MAX_STREAK_BONUS = 100;
    const TIMEOUT_FEEDBACK_MS = 2400;
    const $ = selector => document.querySelector(selector);

    let questionBank = [];
    let session = null;
    let activeQuestion = null;
    let questionDeadline = 0;
    let questionStartedAt = 0;
    let timerInterval = null;
    let autoAdvanceTimeout = null;
    let questionResolved = false;
    let previousConfig = null;

    function validQuestion(question) {
        return question
            && typeof question === "object"
            && typeof question.id === "string"
            && question.id.trim()
            && question.status === "approved"
            && typeof question.domain === "string"
            && question.domain.trim()
            && typeof question.skill === "string"
            && question.skill.trim()
            && ["Easy", "Medium", "Hard"].includes(question.difficulty)
            && typeof question.passage === "string"
            && question.passage.trim()
            && typeof question.question === "string"
            && question.question.trim()
            && Array.isArray(question.options)
            && question.options.length >= 2
            && question.options.every(option => typeof option === "string" && option.length > 0)
            && Number.isInteger(question.answerIndex)
            && question.answerIndex >= 0
            && question.answerIndex < question.options.length
            && typeof question.explanationText === "string"
            && question.explanationText.trim();
    }

    function setError(message) {
        const error = $("#rush-error");
        error.textContent = message;
        error.hidden = !message;
    }

    function shuffle(items) {
        const shuffled = items.slice();
        for (let index = shuffled.length - 1; index > 0; index -= 1) {
            const swapIndex = Math.floor(Math.random() * (index + 1));
            [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
        }
        return shuffled;
    }

    function loadQuestionBank() {
        return Promise.all(DATA_FILES.map(async file => {
            const response = await fetch(file);
            if (!response.ok) throw new Error(`${file} returned HTTP ${response.status}.`);
            const questions = await response.json();
            if (!Array.isArray(questions)) throw new Error(`${file} must contain a JSON array.`);
            return questions;
        })).then(questionFiles => {
            const questions = questionFiles.flat();
            const invalid = questions.find(question =>
                question && question.status === "approved" && !validQuestion(question)
            );
            if (invalid) {
                throw new Error(`Approved question ${invalid.id || "(unknown ID)"} has invalid or incomplete fields.`);
            }

            questionBank = questions.filter(question => question && question.status === "approved");
            const ids = new Set();
            questionBank.forEach(question => {
                if (ids.has(question.id)) throw new Error(`Duplicate approved question ID: ${question.id}.`);
                ids.add(question.id);
            });
            if (!questionBank.length) throw new Error("No approved Reading and Writing questions were found.");

            $("#bank-status").textContent = `${questionBank.length.toLocaleString()} approved questions ready across four Reading and Writing topics.`;
            $("#start-button").disabled = false;
            $("#start-button").textContent = "Start Speed Rush";
        });
    }

    function selectedConfig() {
        return {
            count: Number($("#question-count").value),
            topic: $("#topic-filter").value,
            difficulty: $("#difficulty-filter").value,
            pace: $("#pace-filter").value
        };
    }

    function pickQuestions(config) {
        const pool = questionBank.filter(question =>
            (!config.topic || question.domain === config.topic)
            && (config.difficulty === "Mixed" || question.difficulty === config.difficulty)
        );
        return {
            available: pool.length,
            questions: shuffle(pool).slice(0, config.count)
        };
    }

    function resetClock() {
        if (timerInterval !== null) {
            window.clearInterval(timerInterval);
            timerInterval = null;
        }
        if (autoAdvanceTimeout !== null) {
            window.clearTimeout(autoAdvanceTimeout);
            autoAdvanceTimeout = null;
        }
    }

    function startSession(config) {
        resetClock();
        setError("");
        const selection = pickQuestions(config);
        if (!selection.questions.length) {
            setError("No approved questions match these settings. Choose another topic or difficulty.");
            return;
        }

        previousConfig = { ...config };
        session = {
            questions: selection.questions,
            index: 0,
            score: 0,
            correct: 0,
            incorrect: 0,
            skipped: 0,
            streak: 0,
            longestStreak: 0,
            responseTimeMs: 0,
            startedAt: Date.now(),
            timeLimitMs: PACE_SECONDS[config.pace] * 1000
        };
        $("#setup-panel").hidden = true;
        $("#results-panel").hidden = true;
        $("#game-panel").hidden = false;
        if (selection.questions.length < config.count) {
            $("#bank-status").textContent = `Only ${selection.available} questions match those settings, so this round will use ${selection.questions.length}.`;
        } else {
            $("#bank-status").textContent = `${selection.questions.length} questions selected.`;
        }
        showQuestion();
    }

    function updateLiveStats() {
        $("#live-score").textContent = session.score.toLocaleString();
        $("#live-streak").textContent = session.streak.toLocaleString();
    }

    function addChoiceClass(index, className) {
        const choice = $("#answer-choices").querySelector(`[data-answer-index="${index}"]`);
        if (choice) choice.classList.add(className);
    }

    function showQuestion() {
        resetClock();
        questionResolved = false;
        activeQuestion = session.questions[session.index];
        const paceSeconds = session.timeLimitMs / 1000;

        $("#question-progress").textContent = `Question ${session.index + 1} of ${session.questions.length}`;
        $("#challenge-progress").style.width = `${((session.index + 1) / session.questions.length) * 100}%`;
        $(".rush-progress-track").setAttribute("aria-valuemax", String(session.questions.length));
        $(".rush-progress-track").setAttribute("aria-valuenow", String(session.index + 1));
        $("#question-topic").textContent = activeQuestion.domain;
        $("#question-skill").textContent = activeQuestion.skill;
        $("#question-difficulty").textContent = activeQuestion.difficulty;
        $("#question-prompt").dataset.questionId = activeQuestion.id;
        $("#question-difficulty").className = `rush-tag rush-tag-difficulty difficulty-${activeQuestion.difficulty.toLowerCase()}`;
        $("#question-passage").textContent = activeQuestion.passage;
        $("#question-prompt").textContent = activeQuestion.question;
        $("#answer-choices").replaceChildren($("#answer-choices").querySelector("legend"));
        activeQuestion.options.forEach((option, index) => {
            const label = document.createElement("label");
            label.className = "rush-choice";
            label.dataset.answerIndex = String(index);
            const input = document.createElement("input");
            input.type = "radio";
            input.name = "answer";
            input.value = String(index);
            const text = document.createElement("span");
            text.textContent = `${LETTERS[index] || index + 1}. ${option}`;
            label.append(input, text);
            $("#answer-choices").append(label);
        });

        $("#answer-feedback").replaceChildren();
        $("#answer-feedback").hidden = true;
        $("#answer-feedback").className = "rush-feedback";
        $("#points-detail").textContent = "";
        $("#next-button").hidden = true;
        $("#submit-button").hidden = false;
        $("#submit-button").disabled = true;
        $("#skip-button").hidden = false;
        $("#answer-choices").disabled = false;
        $(".rush-timer-card").classList.remove("is-warning");
        updateLiveStats();

        questionStartedAt = performance.now();
        questionDeadline = questionStartedAt + session.timeLimitMs;
        renderTimer(paceSeconds);
        timerInterval = window.setInterval(updateTimer, 100);
    }

    function formatTimer(milliseconds) {
        const totalSeconds = Math.ceil(milliseconds / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    function renderTimer(remainingMs) {
        const totalMs = session.timeLimitMs;
        const boundedRemaining = Math.max(0, Math.min(totalMs, remainingMs));
        const ratio = boundedRemaining / totalMs;
        const seconds = Math.ceil(boundedRemaining / 1000);
        $("#timer-display").textContent = formatTimer(boundedRemaining);
        $("#timer-display").setAttribute("aria-label", `${seconds} seconds remaining`);
        $("#timer-progress").style.width = `${ratio * 100}%`;
        $(".rush-timer-track").setAttribute("aria-valuemax", String(totalMs / 1000));
        $(".rush-timer-track").setAttribute("aria-valuenow", String(seconds));
        $(".rush-timer-card").classList.toggle("is-warning", boundedRemaining <= 10000);
    }

    function updateTimer() {
        const remainingMs = questionDeadline - performance.now();
        renderTimer(remainingMs);
        if (remainingMs <= 0) resolveQuestion("skipped", null, session.timeLimitMs, true);
    }

    function showFeedback(status, scoreDetails, timedOut) {
        const feedback = $("#answer-feedback");
        feedback.replaceChildren();
        feedback.hidden = false;
        feedback.className = `rush-feedback${status === "correct" ? "" : status === "incorrect" ? " is-incorrect" : " is-skipped"}`;

        const heading = document.createElement("strong");
        if (status === "correct") {
            heading.textContent = "Correct! Great work.";
        } else if (status === "incorrect") {
            heading.textContent = `Not quite. The correct answer is ${LETTERS[activeQuestion.answerIndex] || activeQuestion.answerIndex + 1}.`;
        } else {
            heading.textContent = timedOut ? "Time’s up. Here’s how to solve it:" : "Skipped. Here’s the explanation:";
        }

        const correctAnswer = document.createElement("p");
        correctAnswer.textContent = `Correct answer: ${LETTERS[activeQuestion.answerIndex] || activeQuestion.answerIndex + 1}. ${activeQuestion.options[activeQuestion.answerIndex]}`;
        const explanation = document.createElement("p");
        explanation.textContent = activeQuestion.explanationText;
        feedback.append(heading, correctAnswer, explanation);

        $("#points-detail").textContent = scoreDetails
            ? `+${scoreDetails.total} points · ${scoreDetails.base} base + ${scoreDetails.time} time + ${scoreDetails.streak} streak`
            : "No points this time — your next answer can start a new streak.";
        $("#next-button").textContent = session.index === session.questions.length - 1 ? "See results" : "Next question";
        $("#next-button").hidden = false;
        $("#submit-button").hidden = true;
        $("#skip-button").hidden = true;

        if (timedOut) {
            autoAdvanceTimeout = window.setTimeout(advanceQuestion, TIMEOUT_FEEDBACK_MS);
        }
    }

    function resolveQuestion(status, selectedIndex, responseMs, timedOut) {
        if (questionResolved || !session) return;
        questionResolved = true;
        resetClock();
        const safeResponseMs = Math.max(0, Math.min(session.timeLimitMs, responseMs));
        session.responseTimeMs += safeResponseMs;
        $("#answer-choices").disabled = true;

        let scoreDetails = null;
        if (status === "correct") {
            session.correct += 1;
            session.streak += 1;
            session.longestStreak = Math.max(session.longestStreak, session.streak);
            const remainingSeconds = Math.max(0, (session.timeLimitMs - safeResponseMs) / 1000);
            const base = BASE_POINTS;
            const time = Math.floor(remainingSeconds * POINTS_PER_SECOND_LEFT);
            const streak = Math.min(MAX_STREAK_BONUS, (session.streak - 1) * STREAK_BONUS_STEP);
            const total = base + time + streak;
            session.score += total;
            scoreDetails = { base, time, streak, total };
            addChoiceClass(selectedIndex, "is-correct");
        } else {
            if (status === "incorrect") {
                session.incorrect += 1;
                addChoiceClass(activeQuestion.answerIndex, "is-correct");
                addChoiceClass(selectedIndex, "is-incorrect");
            } else {
                session.skipped += 1;
                addChoiceClass(activeQuestion.answerIndex, "is-correct");
            }
            session.streak = 0;
        }

        updateLiveStats();
        showFeedback(status, scoreDetails, timedOut);
    }

    function advanceQuestion() {
        if (!session || !questionResolved) return;
        if (autoAdvanceTimeout !== null) {
            window.clearTimeout(autoAdvanceTimeout);
            autoAdvanceTimeout = null;
        }
        if (session.index + 1 >= session.questions.length) {
            finishSession();
            return;
        }
        session.index += 1;
        showQuestion();
    }

    function formatSeconds(milliseconds) {
        return `${(milliseconds / 1000).toFixed(1)} sec`;
    }

    function finishSession() {
        resetClock();
        $("#game-panel").hidden = true;
        $("#results-panel").hidden = false;
        const attempted = session.correct + session.incorrect;
        const accuracy = attempted ? Math.round((session.correct / attempted) * 100) : 0;
        const averageResponse = session.questions.length
            ? session.responseTimeMs / session.questions.length
            : 0;
        const elapsed = Math.max(0, Date.now() - session.startedAt);
        $("#result-score").textContent = session.score.toLocaleString();
        $("#result-correct").textContent = session.correct.toLocaleString();
        $("#result-incorrect").textContent = session.incorrect.toLocaleString();
        $("#result-skipped").textContent = session.skipped.toLocaleString();
        $("#result-accuracy").textContent = `${accuracy}%`;
        $("#result-streak").textContent = session.longestStreak.toLocaleString();
        $("#result-average").textContent = formatSeconds(averageResponse);
        $("#result-total-time").textContent = formatSeconds(elapsed);
        $("#results-summary").textContent = `${session.questions.length} questions · ${session.correct} correct · ${session.skipped} skipped or timed out`;
    }

    $("#setup-form").addEventListener("submit", event => {
        event.preventDefault();
        if (!questionBank.length) return;
        startSession(selectedConfig());
    });

    $("#answer-form").addEventListener("change", event => {
        if (event.target.matches('input[name="answer"]')) {
            $("#submit-button").disabled = false;
            $("#answer-choices").querySelectorAll(".rush-choice").forEach(choice => {
                choice.classList.toggle("is-selected", choice.contains(event.target));
            });
        }
    });

    $("#answer-form").addEventListener("submit", event => {
        event.preventDefault();
        if (questionResolved) return;
        const selected = $("#answer-choices").querySelector('input[name="answer"]:checked');
        if (!selected) return;
        const remainingMs = questionDeadline - performance.now();
        if (remainingMs <= 0) {
            resolveQuestion("skipped", null, session.timeLimitMs, true);
            return;
        }
        const selectedIndex = Number(selected.value);
        const responseMs = Math.max(0, Math.min(session.timeLimitMs, performance.now() - questionStartedAt));
        const status = selectedIndex === activeQuestion.answerIndex ? "correct" : "incorrect";
        resolveQuestion(status, selectedIndex, responseMs, false);
    });

    $("#skip-button").addEventListener("click", () => {
        if (questionResolved) return;
        const elapsedMs = Math.max(0, Math.min(session.timeLimitMs, performance.now() - questionStartedAt));
        resolveQuestion("skipped", null, elapsedMs, false);
    });
    $("#next-button").addEventListener("click", advanceQuestion);
    $("#restart-button").addEventListener("click", () => {
        if (previousConfig) startSession(previousConfig);
    });
    $("#change-settings-button").addEventListener("click", () => {
        resetClock();
        $("#results-panel").hidden = true;
        $("#setup-panel").hidden = false;
        $("#bank-status").textContent = `${questionBank.length.toLocaleString()} approved questions ready across four Reading and Writing topics.`;
    });

    loadQuestionBank().catch(error => {
        console.error("Could not load the SAT Speed Rush question bank:", error);
        $("#bank-status").textContent = "The question bank could not be loaded.";
        $("#start-button").textContent = "Questions unavailable";
        setError(`${error.message} Check the question files and reload the page.`);
    });
})();
