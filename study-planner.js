"use strict";

(function () {
    const STORAGE_KEY = "woodpeckerSatStudyPlanner.v1";
    const STORAGE_VERSION = 1;
    const DATA_FILES = [
        "data/information_and_ideas_questions.json",
        "data/craft_and_structure_questions.json",
        "data/expression_of_ideas_questions.json",
        "data/standard_conventions.json"
    ];

    const TOPICS = [
        "Words in Context",
        "Text Structure and Purpose",
        "Cross-Text Connections",
        "Central Ideas and Details",
        "Command of Evidence (Textual)",
        "Command of Evidence (Quantitative)",
        "Inferences",
        "Rhetorical Synthesis",
        "Transitions",
        "Boundaries",
        "Form, Structure, and Sense"
    ];

    const TOPIC_DOMAINS = {
        "Words in Context": "Craft and Structure",
        "Text Structure and Purpose": "Craft and Structure",
        "Cross-Text Connections": "Craft and Structure",
        "Central Ideas and Details": "Information and Ideas",
        "Command of Evidence (Textual)": "Information and Ideas",
        "Command of Evidence (Quantitative)": "Information and Ideas",
        "Inferences": "Information and Ideas",
        "Rhetorical Synthesis": "Expression of Ideas",
        "Transitions": "Expression of Ideas",
        "Boundaries": "Standard English Conventions",
        "Form, Structure, and Sense": "Standard English Conventions"
    };

    const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

    let allQuestions = [];
    let questionsBySkill = {};
    let state = {
        version: STORAGE_VERSION,
        studentId: null,
        onboarding: null,
        diagnostic: {
            completed: false,
            topicAccuracy: {},
            attempts: []
        },
        mistakes: [],
        questionAttempts: {},
        weeklyPlans: [],
        activityCompletions: {},
        studyStreak: { lastDate: null, count: 0 },
        settings: { lastPlanWeek: null }
    };

    let currentView = "onboarding";
    let onboardingStep = 1;
    let diagnosticIndex = 0;
    let diagnosticQuestions = [];
    let diagnosticAnswers = {};
    let currentWeekStart = null;

    // DOM elements
    const $ = s => document.querySelector(s);
    const $$ = s => Array.from(document.querySelectorAll(s));

    function showView(view) {
        $$(".sp-section").forEach(el => el.classList.remove("active"));
        const el = $(`#sp-view-${view}`);
        if (el) el.classList.add("active");
        currentView = view;
        updatePageHeader(view);
    }

    function updatePageHeader(view) {
        const title = $("#sp-page-title");
        const subtitle = $("#sp-page-subtitle");
        const config = {
            onboarding: ["Create Your Study Plan", "Tell us your goals, schedule, and weaknesses so we can build a personalized weekly plan."],
            diagnostic: ["Diagnostic Assessment", "Answer a few questions to identify your weakest Reading & Writing topics."],
            calendar: ["Your Weekly Study Plan", "Assignment completion updates automatically when you finish the assigned questions or practice test."],
            dashboard: ["Progress Dashboard", "Track your accuracy, study time, and completion streak."],
            settings: ["Settings & Data", "Manage your planner data and reset options."]
        };
        if (config[view]) {
            title.textContent = config[view][0];
            subtitle.textContent = config[view][1];
        }
    }

    function toast(message) {
        const t = $("#sp-toast");
        t.textContent = message;
        t.classList.add("show");
        setTimeout(() => t.classList.remove("show"), 3000);
    }

    function getEstimatedMinutes(activity) {
        const minutes = Number(activity.estimatedTime);
        return Number.isFinite(minutes) && minutes > 0 ? minutes : 0;
    }

    function sortQuestionsForPlan(questions, hoursPerWeek) {
        const difficultyRank = { Easy: 1, Medium: 2, Hard: 3 };
        const targetRank = hoursPerWeek >= 6 ? 3 : hoursPerWeek >= 3 ? 2 : 1;
        return questions.slice().sort((a, b) => {
            const rankA = difficultyRank[a.difficulty] || 2;
            const rankB = difficultyRank[b.difficulty] || 2;
            return Math.abs(rankA - targetRank) - Math.abs(rankB - targetRank) ||
                rankB - rankA ||
                a.id.localeCompare(b.id);
        });
    }

    function modal(title, message, onConfirm) {
        $("#sp-modal-title").textContent = title;
        $("#sp-modal-message").textContent = message;
        $("#sp-modal-overlay").classList.add("open");
        $("#sp-modal-confirm").onclick = function () {
            $("#sp-modal-overlay").classList.remove("open");
            if (onConfirm) onConfirm();
        };
        $("#sp-modal-cancel").onclick = function () {
            $("#sp-modal-overlay").classList.remove("open");
        };
    }

    function loadQuestions() {
        const loader = window.WoodpeckerLearningCore
            ? window.WoodpeckerLearningCore.loadQuestions()
            : Promise.all(DATA_FILES.map(f => fetch(f).then(r => r.json()))).then(payloads => ({ questions: payloads.flat().filter(q => q && q.status === "approved") }));
        return loader
            .then(result => {
                allQuestions = (result.questions || []).filter(q => q && q.status === "approved");
                if (result.errors && result.errors.length) {
                    console.warn("Some approved questions were skipped during validation:", result.errors);
                }
                questionsBySkill = {};
                allQuestions.forEach(q => {
                    if (!questionsBySkill[q.skill]) questionsBySkill[q.skill] = [];
                    questionsBySkill[q.skill].push(q);
                });
                // Sort each skill by difficulty for consistent selection
                Object.keys(questionsBySkill).forEach(skill => {
                    questionsBySkill[skill].sort((a, b) => {
                        const d = { Easy: 1, Medium: 2, Hard: 3 };
                        return (d[a.difficulty] || 2) - (d[b.difficulty] || 2);
                    });
                });
                loadState();
                const requestedView = new URLSearchParams(window.location.search).get("view");
                if (requestedView === "edit" && state.onboarding) {
                    populateOnboardingForm(state.onboarding);
                    $("#sp-onboarding-step-title").textContent = "Change Your Study Plan";
                    $("#sp-onboarding-finish").textContent = "Save Changes";
                    showView("onboarding");
                } else if (requestedView === "dashboard" || requestedView === "mistakes" ||
                    requestedView === "calendar" && state.onboarding) {
                    showView(requestedView === "mistakes" ? "dashboard" : requestedView);
                    if (requestedView === "calendar") renderCalendar();
                    if (requestedView === "mistakes") {
                        setTimeout(() => {
                            const mistakes = document.querySelector("#sp-mistake-list");
                            if (mistakes) mistakes.scrollIntoView({ block: "start" });
                        }, 0);
                    }
                } else if (state.onboarding) {
                    if (!state.diagnostic.completed && state.onboarding.takeDiagnostic) {
                        showView("diagnostic");
                        startDiagnostic();
                    } else {
                        showView("calendar");
                        renderCalendar();
                    }
                } else {
                    showView("onboarding");
                }
                renderDashboard();
            });
    }

    function loadState() {
        try {
            const snapshot = window.WoodpeckerLearningCore && window.WoodpeckerLearningCore.readSnapshot();
            const saved = snapshot && snapshot.plannerState
                ? snapshot.plannerState
                : JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
            if (!saved || saved.version !== STORAGE_VERSION) {
                if (snapshot && snapshot.studentId) state.studentId = snapshot.studentId;
                else if (window.WoodpeckerLearningCore) state.studentId = window.WoodpeckerLearningCore.createStudentId();
                return;
            }
            state = saved;
            if (snapshot && snapshot.studentId) state.studentId = snapshot.studentId;
            // Merge new fields for backward compatibility
            if (!state.settings) state.settings = {};
            if (!state.studyStreak) state.studyStreak = { lastDate: null, count: 0 };
            if (!state.questionAttempts) state.questionAttempts = {};
            if (!state.mistakes) state.mistakes = [];
            if (!state.activityCompletions) state.activityCompletions = {};
            if (!state.weeklyPlans) state.weeklyPlans = [];
            if (!state.studentId) state.studentId = window.WoodpeckerLearningCore
                ? window.WoodpeckerLearningCore.createStudentId()
                : "wps-" + Date.now().toString(36);
            if (!state.bookmarkedQuestions) state.bookmarkedQuestions = [];
            if (!state.currentAssignment) state.currentAssignment = null;
            if (!state.masteredConcepts) state.masteredConcepts = [];
        } catch (e) {
            console.error("Could not load planner state:", e);
            toast(`Saved planner progress could not be loaded: ${e.message}`);
        }
    }

    function saveState() {
        try {
            if (!state.settings) state.settings = {};
            state.settings.lastSavedAt = new Date().toISOString();
            if (window.WoodpeckerLearningCore) {
                window.WoodpeckerLearningCore.savePlannerState(state);
            } else {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            }
        } catch (e) {
            console.error("Could not save planner state:", e);
            toast("Progress could not be saved to this browser.");
        }
    }

    // ---------- Onboarding ----------
    function initOnboarding() {
        const form = $("#sp-onboarding-form");
        const nextBtn = $("#sp-onboarding-next");
        const finishBtn = $("#sp-onboarding-finish");
        const prevBtn = $("#sp-onboarding-prev");

        // Day checkboxes
        $$("#sp-study-days input").forEach(cb => {
            cb.addEventListener("change", validateOnboarding);
        });

        // Topic checkboxes
        $$("#sp-weak-topics input").forEach(cb => {
            cb.addEventListener("change", function () {
                this.parentElement.classList.toggle("selected", this.checked);
                validateOnboarding();
            });
        });

        // Form inputs
        $$("#sp-onboarding-form input, #sp-onboarding-form select").forEach(input => {
            input.addEventListener("input", validateOnboarding);
        });

        nextBtn.addEventListener("click", () => {
            if (onboardingStep < 3) {
                onboardingStep++;
                renderOnboardingStep();
            }
        });

        prevBtn.addEventListener("click", () => {
            if (onboardingStep > 1) {
                onboardingStep--;
                renderOnboardingStep();
            }
        });

        finishBtn.addEventListener("click", finishOnboarding);

        $("#sp-onboarding-cancel").addEventListener("click", () => {
            if (state.onboarding) {
                showView("calendar");
                renderCalendar();
            } else {
                showView("onboarding");
            }
        });

        renderOnboardingStep();
        validateOnboarding();
    }

    function populateOnboardingForm(onboarding) {
        $("#sp-hours-per-week").value = onboarding.hoursPerWeek || 5;
        $("#sp-duration-per-day").value = onboarding.durationPerDay || 45;
        $("#sp-test-date").value = onboarding.testDate || "";
        $("#sp-current-score").value = onboarding.currentScore || "";
        $("#sp-target-score").value = onboarding.targetScore || 650;
        $("#sp-take-diagnostic").checked = Boolean(onboarding.takeDiagnostic);

        const studyDays = new Set(onboarding.studyDays || []);
        $$("#sp-study-days input").forEach(input => {
            input.checked = studyDays.has(input.value);
        });

        const weakTopics = new Set(onboarding.weakTopics || []);
        $$("#sp-weak-topics input").forEach(input => {
            input.checked = weakTopics.has(input.value);
            input.parentElement.classList.toggle("selected", input.checked);
        });
    }

    function renderOnboardingStep() {
        $$("#sp-onboarding-step-1, #sp-onboarding-step-2, #sp-onboarding-step-3").forEach(el => el.style.display = "none");
        $(`#sp-onboarding-step-${onboardingStep}`).style.display = "block";

        const prevBtn = $("#sp-onboarding-prev");
        const nextBtn = $("#sp-onboarding-next");
        const finishBtn = $("#sp-onboarding-finish");

        prevBtn.style.display = onboardingStep === 1 ? "none" : "inline-block";
        if (onboardingStep === 3) {
            nextBtn.style.display = "none";
            finishBtn.style.display = "inline-block";
        } else {
            nextBtn.style.display = "inline-block";
            finishBtn.style.display = "none";
        }

        // Update step indicator
        $$(".sp-step").forEach((step, i) => {
            step.classList.remove("active", "completed");
            if (i < onboardingStep - 1) step.classList.add("completed");
            else if (i === onboardingStep - 1) step.classList.add("active");
        });

        // Set default test date (3 months from now)
        if (onboardingStep === 2 && !$("#sp-test-date").value) {
            const d = new Date();
            d.setMonth(d.getMonth() + 3);
            $("#sp-test-date").value = d.toISOString().split("T")[0];
        }
    }

    function validateOnboarding() {
        const nextBtn = $("#sp-onboarding-next");
        const finishBtn = $("#sp-onboarding-finish");
        let valid = true;

        if (onboardingStep === 1) {
            const hours = $("#sp-hours-per-week").value;
            const duration = $("#sp-duration-per-day").value;
            const days = $$("#sp-study-days input:checked").length;
            valid = hours && duration && days > 0;
        } else if (onboardingStep === 2) {
            const testDate = $("#sp-test-date").value;
            const target = $("#sp-target-score").value;
            valid = testDate && target;
        } else if (onboardingStep === 3) {
            const topics = $$("#sp-weak-topics input:checked").length;
            valid = topics > 0;
        }

        if (onboardingStep === 3) {
            finishBtn.disabled = !valid;
        } else {
            nextBtn.disabled = !valid;
        }
    }

    function finishOnboarding() {
        if (!state.studentId && window.WoodpeckerLearningCore) {
            state.studentId = window.WoodpeckerLearningCore.createStudentId();
        }
        const hours = parseInt($("#sp-hours-per-week").value);
        const duration = parseInt($("#sp-duration-per-day").value);
        const days = $$("#sp-study-days input:checked").map(cb => cb.value);
        const testDate = $("#sp-test-date").value;
        const currentScore = $("#sp-current-score").value ? parseInt($("#sp-current-score").value) : null;
        const targetScore = parseInt($("#sp-target-score").value);
        const weakTopics = $$("#sp-weak-topics input:checked").map(cb => cb.value);
        const takeDiagnostic = $("#sp-take-diagnostic").checked;

        state.onboarding = {
            hoursPerWeek: hours,
            durationPerDay: duration,
            studyDays: days,
            testDate: testDate,
            currentScore: currentScore,
            targetScore: targetScore,
            weakTopics: weakTopics,
            takeDiagnostic: takeDiagnostic,
            createdAt: state.onboarding && state.onboarding.createdAt || new Date().toISOString()
        };
        saveState();

        if (takeDiagnostic && !state.diagnostic.completed) {
            showView("diagnostic");
            startDiagnostic();
        } else {
            generateWeeklyPlan();
            showView("calendar");
            renderCalendar();
        }
    }

    // ---------- Diagnostic ----------
    function startDiagnostic() {
        // Pick 2 questions per topic area, 12 total
        const diagSkills = [
            "Words in Context", "Text Structure and Purpose", "Cross-Text Connections",
            "Central Ideas and Details", "Command of Evidence (Textual)", "Command of Evidence (Quantitative)", "Inferences",
            "Rhetorical Synthesis", "Transitions", "Boundaries", "Form, Structure, and Sense"
        ];
        diagnosticQuestions = [];
        diagSkills.forEach(skill => {
            const pool = (questionsBySkill[skill] || []).slice(0, 2);
            pool.forEach(q => diagnosticQuestions.push({ ...q, diagSkill: skill }));
        });
        // Shuffle
        diagnosticQuestions.sort(() => Math.random() - 0.5);
        diagnosticQuestions = diagnosticQuestions.slice(0, 12);
        diagnosticAnswers = {};
        diagnosticIndex = 0;
        renderDiagnostic();
    }

    function renderDiagnostic() {
        const progress = $("#sp-diagnostic-progress");
        const stage = $("#sp-diagnostic-stage");
        const nextBtn = $("#sp-diagnostic-next");
        const finishBtn = $("#sp-diagnostic-finish");
        const skipBtn = $("#sp-diagnostic-skip");

        progress.textContent = `Question ${diagnosticIndex + 1} of ${diagnosticQuestions.length}`;
        nextBtn.style.display = diagnosticIndex < diagnosticQuestions.length - 1 ? "inline-block" : "none";
        finishBtn.style.display = diagnosticIndex === diagnosticQuestions.length - 1 ? "inline-block" : "none";
        skipBtn.style.display = diagnosticIndex === 0 ? "inline-block" : "none";

        if (diagnosticIndex >= diagnosticQuestions.length) {
            finishDiagnostic();
            return;
        }

        const q = diagnosticQuestions[diagnosticIndex];
        const selected = diagnosticAnswers[q.id];
        let optionsHtml = "";
        q.options.forEach((opt, i) => {
            const checked = selected === i ? "selected" : "";
            optionsHtml += `<li><button class="sp-diagnostic-option-btn ${checked}" data-idx="${i}">
                <span class="sp-diagnostic-option-letter">${["A","B","C","D"][i]}</span>
                <span>${opt}</span>
            </button></li>`;
        });

        stage.innerHTML = `
            <div class="sp-diagnostic-question">
                <div class="sp-diagnostic-passage">${q.passage}</div>
                <h2 class="sp-diagnostic-question-text">${q.question}</h2>
                <ul class="sp-diagnostic-options">${optionsHtml}</ul>
            </div>
        `;

        stage.querySelectorAll(".sp-diagnostic-option-btn").forEach(btn => {
            btn.addEventListener("click", function () {
                const idx = parseInt(this.dataset.idx);
                diagnosticAnswers[q.id] = idx;
                stage.querySelectorAll(".sp-diagnostic-option-btn").forEach(b => b.classList.remove("selected"));
                this.classList.add("selected");
                nextBtn.disabled = false;
                if (diagnosticIndex === diagnosticQuestions.length - 1) finishBtn.disabled = false;
            });
        });
        nextBtn.disabled = diagnosticAnswers[q.id] === undefined;
        finishBtn.disabled = diagnosticAnswers[q.id] === undefined;
    }

    $("#sp-diagnostic-next").addEventListener("click", () => {
        diagnosticIndex++;
        renderDiagnostic();
    });

    $("#sp-diagnostic-finish").addEventListener("click", finishDiagnostic);
    $("#sp-diagnostic-skip").addEventListener("click", () => {
        state.diagnostic.completed = true;
        saveState();
        generateWeeklyPlan();
        showView("calendar");
        renderCalendar();
    });

    function finishDiagnostic() {
        // Calculate accuracy per topic
        const topicAccuracy = {};
        const attempts = [];
        diagnosticQuestions.forEach(q => {
            const skill = q.diagSkill;
            const correct = diagnosticAnswers[q.id] === q.answerIndex;
            if (!topicAccuracy[skill]) topicAccuracy[skill] = { correct: 0, total: 0 };
            topicAccuracy[skill].total++;
            if (correct) topicAccuracy[skill].correct++;
            attempts.push({
                id: q.id,
                topic: skill,
                correct: correct,
                date: new Date().toISOString().split("T")[0],
                attempts: 1
            });
        });

        state.diagnostic = {
            completed: true,
            topicAccuracy: topicAccuracy,
            attempts: attempts,
            completedAt: new Date().toISOString()
        };
        // Merge into questionAttempts and mistakes
        attempts.forEach(a => {
            state.questionAttempts[a.id] = {
                topic: a.topic,
                correct: a.correct,
                date: a.date,
                attempts: a.attempts
            };
            if (!a.correct) {
                state.mistakes.push({ ...a });
            }
        });
        saveState();
        generateWeeklyPlan();
        showView("calendar");
        renderCalendar();
        renderDashboard();
    }

    // ---------- Weekly Plan Generation ----------
    function generateWeeklyPlan(weekStartOverride = null) {
        if (!state.onboarding) return;

        const now = new Date();
        const weekStart = weekStartOverride || getMonday(now);
        const weekKey = weekStart.toISOString().split("T")[0];

        // Check if plan already exists for this week (preserve completions)
        const existingPlan = state.weeklyPlans.find(p => p.weekStart === weekKey);
        const existingActivities = existingPlan ? existingPlan.activities : [];
        const existingCompletions = {};
        existingActivities.forEach(a => { existingCompletions[a.id] = !!state.activityCompletions[a.id]; });

        const onboarding = state.onboarding;
        const hoursPerWeek = onboarding.hoursPerWeek;
        const activityKey = `${weekKey}-${hoursPerWeek}h`;
        const studyDays = onboarding.studyDays;
        const testDate = new Date(onboarding.testDate);
        const daysUntilTest = Math.max(1, Math.ceil((testDate - now) / (86400 * 1000)));
        const weeksUntilTest = Math.max(1, Math.ceil(daysUntilTest / 7));

        // Calculate topic priorities
        const topicPriority = {};
        TOPICS.forEach(topic => {
            let priority = 1;
            // Onboarding weak topics get boost
            if (onboarding.weakTopics.includes(topic)) priority += 3;
            // Diagnostic accuracy
            const acc = state.diagnostic.topicAccuracy[topic];
            if (acc) {
                const ratio = acc.correct / Math.max(1, acc.total);
                if (ratio < 0.4) priority += 3;
                else if (ratio < 0.6) priority += 2;
                else if (ratio < 0.8) priority += 1;
            }
            // Recent mistakes
            const recentMistakes = state.mistakes.filter(m => m.topic === topic).length;
            priority += Math.min(recentMistakes, 3);
            topicPriority[topic] = priority;
        });

        // Total available minutes per week
        const totalMinutes = hoursPerWeek * 60;
        // Build activities
        const activities = [];
        let remainingMinutes = totalMinutes;

        // Activity type: Full Practice Test (every 2 weeks, max 1 per week)
        const weekNumber = Math.floor((weekStart - new Date(state.onboarding.createdAt || now)) / (7 * 86400 * 1000));
        const scheduleTest = weekNumber % 2 === 0 && remainingMinutes >= 65;

        if (scheduleTest && remainingMinutes >= 65) {
            activities.push({
                id: `act-${activityKey}-test`,
                day: studyDays[0],
                type: "Full Practice Test",
                title: "Full SAT Reading & Writing Practice Test",
                description: "Take a full-length digital practice test (Module 1 + Module 2) to measure progress.",
                topic: "Full Test",
                estimatedTime: 65,
                questionCount: 54,
                difficulty: "Mixed",
                resourceUrl: `practice-test.html?assignment=${encodeURIComponent(`act-${activityKey}-test`)}`,
                completed: existingCompletions[`act-${activityKey}-test`] || false,
                questionIds: []
            });
            remainingMinutes -= 65;
        }

        // Mistake Review (prioritize incorrect questions)
        const incorrectQuestions = state.mistakes.filter(m => state.activityCompletions[m.id + "-review"] !== true);
        if (incorrectQuestions.length > 0 && remainingMinutes >= 15) {
            const reviewCount = Math.min(incorrectQuestions.length, Math.ceil(remainingMinutes / 3));
            const reviewMinutes = Math.min(reviewCount * 3, remainingMinutes);
            const reviewIds = incorrectQuestions.slice(0, reviewCount).map(m => m.id);
            const reviewActivityId = `act-${activityKey}-review`;
            activities.push({
                id: reviewActivityId,
                day: studyDays[studyDays.length - 1] || studyDays[0],
                type: "Mistake Review",
                title: "Review Incorrect Questions",
                description: `Re-attempt ${reviewCount} previously incorrect questions from your mistake history.`,
                topic: "Mixed",
                estimatedTime: reviewMinutes,
                questionCount: reviewCount,
                difficulty: "Mixed",
                resourceUrl: `reading-practice.html?assignment=${encodeURIComponent(reviewActivityId)}&ids=${encodeURIComponent(reviewIds.join(","))}&qid=${encodeURIComponent(reviewIds[0] || "")}`,
                completed: existingCompletions[`act-${activityKey}-review`] || false,
                questionIds: reviewIds
            });
            remainingMinutes -= reviewMinutes;
        }

        // Targeted Practice for weakest topics
        const sortedTopics = [...TOPICS].sort((a, b) => topicPriority[b] - topicPriority[a]);
        const targetedSlots = Math.min(sortedTopics.length, Math.ceil(hoursPerWeek / 2));
        let targetedMinutesRemaining = Math.floor(remainingMinutes * 0.5);
        for (let i = 0; i < targetedSlots && remainingMinutes >= 20; i++) {
            const topic = sortedTopics[i];
            if (!topic || topicPriority[topic] <= 1) continue;
            const pool = sortQuestionsForPlan((questionsBySkill[topic] || []).filter(q => {
                const attempt = state.questionAttempts[q.id];
                if (!attempt) return true;
                return !(attempt.attempts >= 3 && attempt.correct);
            }), hoursPerWeek);
            if (pool.length === 0) continue;
            const slotMinutes = Math.ceil(targetedMinutesRemaining / (targetedSlots - i));
            const questionCount = Math.min(Math.floor(slotMinutes / 2), pool.length);
            if (questionCount < 3) continue;
            const estTime = questionCount * 2;
            const selectedQuestions = pool.slice(0, questionCount);
            const selectedIds = selectedQuestions.map(q => q.id);
            const difficulty = selectedQuestions.some(q => q && q.difficulty === "Hard")
                ? "Hard"
                : selectedQuestions.some(q => q && q.difficulty === "Medium") ? "Medium" : "Easy";
            activities.push({
                id: `act-${activityKey}-targeted-${i}`,
                day: studyDays[i % studyDays.length],
                type: "Targeted Practice",
                title: `Targeted Practice: ${topic}`,
                description: `Practice ${questionCount} questions focused on ${topic} (${TOPIC_DOMAINS[topic]}).`,
                topic: topic,
                estimatedTime: estTime,
                questionCount: questionCount,
                difficulty: difficulty,
                resourceUrl: `reading-practice.html?assignment=${encodeURIComponent(`act-${activityKey}-targeted-${i}`)}&ids=${encodeURIComponent(selectedIds.join(","))}&qid=${encodeURIComponent(selectedIds[0] || "")}&domain=${encodeURIComponent(TOPIC_DOMAINS[topic])}`,
                completed: existingCompletions[`act-${activityKey}-targeted-${i}`] || false,
                questionIds: selectedIds
            });
            remainingMinutes -= estTime;
            targetedMinutesRemaining -= estTime;
        }

        // Mixed Practice
        if (remainingMinutes >= 20) {
            const mixedCount = Math.min(
                Math.floor(remainingMinutes / 9),
                Math.floor((remainingMinutes - 25) / 3)
            );
            if (mixedCount >= 4) {
                const mixedIds = sortQuestionsForPlan(allQuestions, hoursPerWeek)
                    .filter(q => !(state.questionAttempts[q.id] && state.questionAttempts[q.id].attempts >= 3 && state.questionAttempts[q.id].correct))
                    .slice(0, mixedCount * 3)
                    .filter((q, i) => i % 2 === 0)
                    .slice(0, mixedCount)
                    .map(q => q.id);
                const actualMixedCount = mixedIds.length;
                if (actualMixedCount >= 4) {
                    activities.push({
                        id: `act-${activityKey}-mixed`,
                        day: studyDays[Math.floor(studyDays.length / 2)],
                        type: "Mixed Practice",
                        title: "Mixed Practice Session",
                        description: `Practice ${actualMixedCount} questions across multiple SAT Reading & Writing topics.`,
                        topic: "Mixed",
                        estimatedTime: actualMixedCount * 3,
                        questionCount: actualMixedCount,
                        difficulty: "Mixed",
                        resourceUrl: `reading-practice.html?assignment=${encodeURIComponent(`act-${activityKey}-mixed`)}&ids=${encodeURIComponent(mixedIds.join(","))}&qid=${encodeURIComponent(mixedIds[0] || "")}`,
                        completed: existingCompletions[`act-${activityKey}-mixed`] || false,
                        questionIds: mixedIds
                    });
                    remainingMinutes -= actualMixedCount * 3;
                }
            }
        }

        // Timed Practice
        if (remainingMinutes >= 25) {
            const timedCount = Math.floor(remainingMinutes / 2);
            const timedIds = sortQuestionsForPlan(allQuestions, hoursPerWeek)
                .filter(q => !(state.questionAttempts[q.id] && state.questionAttempts[q.id].attempts >= 3 && state.questionAttempts[q.id].correct))
                .slice(timedCount, timedCount * 3)
                .slice(0, timedCount)
                .map(q => q.id);
            const actualTimedCount = timedIds.length;
            if (actualTimedCount >= 4) {
                activities.push({
                    id: `act-${activityKey}-timed`,
                    day: studyDays[studyDays.length - 1] || studyDays[0],
                    type: "Timed Practice",
                    title: "Timed Practice Set",
                    description: `Practice ${actualTimedCount} questions under timed conditions to improve pacing.`,
                    topic: "Mixed",
                    estimatedTime: actualTimedCount * 2,
                    questionCount: actualTimedCount,
                    difficulty: "Mixed",
                    resourceUrl: `reading-practice.html?assignment=${encodeURIComponent(`act-${activityKey}-timed`)}&ids=${encodeURIComponent(timedIds.join(","))}&qid=${encodeURIComponent(timedIds[0] || "")}`,
                    completed: existingCompletions[`act-${activityKey}-timed`] || false,
                    questionIds: timedIds
                });
                remainingMinutes -= actualTimedCount * 2;
            }
        }

        // Distribute activities across study days evenly
        const dayActivities = {};
        studyDays.forEach(d => dayActivities[d] = []);
        activities.forEach((a, idx) => {
            const dayIdx = idx % studyDays.length;
            a.day = studyDays[dayIdx];
            dayActivities[a.day].push(a);
        });

        const plan = {
            weekStart: weekKey,
            generatedAt: new Date().toISOString(),
            activities: activities,
            totalEstimatedTime: activities.reduce((sum, a) => sum + getEstimatedMinutes(a), 0)
        };

        // Keep assignments stable when regenerating so unfinished work remains resumable.
        const oldActivitiesById = new Map(existingActivities.map(activity => [activity.id, activity]));
        activities.forEach(activity => {
            const previous = oldActivitiesById.get(activity.id);
            if (!previous) return;
            if (!state.activityCompletions[activity.id] && Array.isArray(previous.questionIds) && previous.questionIds.length) {
                activity.questionIds = previous.questionIds;
                activity.questionCount = previous.questionIds.length;
                activity.resourceUrl = previous.resourceUrl;
            }
        });

        // Replace or add plan
        const existingIdx = state.weeklyPlans.findIndex(p => p.weekStart === weekKey);
        if (existingIdx >= 0) {
            state.weeklyPlans[existingIdx] = plan;
        } else {
            state.weeklyPlans.push(plan);
        }
        state.settings.lastPlanWeek = weekKey;
        saveState();
        currentWeekStart = weekStart;
        return plan;
    }

    function getMonday(date) {
        const d = new Date(date);
        const day = d.getDay() || 7;
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - (day - 1));
        return d;
    }

    // ---------- Calendar Rendering ----------
    function renderCalendar() {
        if (!state.onboarding) return;
        const now = new Date();
        const weekStart = currentWeekStart || getMonday(now);
        currentWeekStart = weekStart;

        const weekLabel = $("#sp-week-label");
        const options = { weekday: 'short', month: 'short', day: 'numeric' };
        const endOfWeek = new Date(weekStart);
        endOfWeek.setDate(endOfWeek.getDate() + 6);
        weekLabel.textContent = `Week of ${weekStart.toLocaleDateString(undefined, options)} \u2013 ${endOfWeek.toLocaleDateString(undefined, options)}`;

        const plan = state.weeklyPlans.find(p => p.weekStart === weekStart.toISOString().split("T")[0]);
        const activities = plan ? plan.activities : [];

        // Group by day
        const byDay = {};
        DAYS.forEach(d => byDay[d] = []);
        activities.forEach(a => {
            if (byDay[a.day]) byDay[a.day].push(a);
        });

        const grid = $("#sp-calendar-grid");
        grid.innerHTML = "";

        let totalCompleted = 0;
        let totalActivities = 0;
        let totalMinutes = 0;

        DAYS.forEach((day, i) => {
            const isToday = i === 0 && isSameWeek(weekStart, now);
            const dayActs = byDay[day] || [];
            totalActivities += dayActs.length;
            dayActs.forEach(a => {
                totalMinutes += getEstimatedMinutes(a);
                if (state.activityCompletions[a.id]) totalCompleted++;
            });

            const col = document.createElement("div");
            col.className = "sp-day-column";
            col.innerHTML = `
                <div class="sp-day-header">
                    <div class="sp-day-name">${day}${isToday ? " \u2022 Today" : ""}</div>
                    <div class="sp-day-date">${formatDateShort(weekStart, i)}</div>
                </div>
                <div class="sp-day-activities" id="sp-day-${day}"></div>
                <div class="sp-day-total">${dayActs.length} activity${dayActs.length !== 1 ? "s" : ""}</div>
            `;

            const actContainer = col.querySelector(`#sp-day-${day}`);
            if (dayActs.length === 0) {
                actContainer.innerHTML = `<div class="sp-empty-day">No activities scheduled</div>`;
            } else {
                dayActs.forEach(a => {
                    const completed = !!state.activityCompletions[a.id];
                    const estimatedMinutes = getEstimatedMinutes(a);
                    const typeClass = `sp-type-${a.type.toLowerCase().replace(/\s+/g, '-')}`;
                    const el = document.createElement("div");
                    el.className = `sp-activity-card${completed ? " completed" : ""}`;
                    el.dataset.activityId = a.id;
                    el.innerHTML = `
                        <div style="flex:1;">
                            <span class="sp-activity-title">${escapeHtml(a.title)}</span>
                            <div class="sp-activity-desc">${escapeHtml(a.description)}</div>
                            <div class="sp-activity-meta">
                                <span class="${typeClass}">${a.type}</span>
                                <span>${estimatedMinutes} min</span>
                                ${a.questionCount ? `<span>${a.questionCount} q</span>` : ""}
                                ${a.difficulty ? `<span>${a.difficulty}</span>` : ""}
                                ${completed ? `<span class="sp-completed-label">Completed automatically</span>` : ""}
                            </div>
                        </div>
                        <div class="sp-activity-actions">
                            <button class="sp-start-btn" data-url="${escapeHtml(a.resourceUrl)}">Start Activity</button>
                        </div>
                    `;

                    const startBtn = el.querySelector(".sp-start-btn");
                    startBtn.addEventListener("click", function (e) {
                        e.stopPropagation();
                        const url = this.dataset.url;
                        if (url) {
                            const current = state.currentAssignment;
                            if (!current || current.id !== a.id) {
                                state.currentAssignment = {
                                    id: a.id,
                                    questionId: a.questionIds && a.questionIds[0] || "",
                                    questionIndex: 0,
                                    updatedAt: new Date().toISOString()
                                };
                                saveState();
                            }
                            window.location.href = url;
                        }
                    });

                    actContainer.appendChild(el);
                });
            }

            grid.appendChild(col);
        });

        // Update stats
        const pct = totalActivities > 0 ? Math.round((totalCompleted / totalActivities) * 100) : 0;
        $("#sp-calendar-stats").innerHTML = `
            <strong>${totalCompleted}</strong> of <strong>${totalActivities}</strong> activities completed this week (${pct}%) &bull;
            <strong>${totalMinutes}</strong> min estimated study time
        `;
    }

    function isSameWeek(d1, d2) {
        const m1 = getMonday(d1);
        const m2 = getMonday(d2);
        return m1.getTime() === m2.getTime();
    }

    function formatDateShort(weekStart, dayOffset) {
        const d = new Date(weekStart);
        d.setDate(d.getDate() + dayOffset);
        return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }

    // ---------- Week Navigation ----------
    $("#sp-prev-week").addEventListener("click", () => {
        currentWeekStart = new Date(currentWeekStart);
        currentWeekStart.setDate(currentWeekStart.getDate() - 7);
        renderCalendar();
    });

    $("#sp-next-week").addEventListener("click", () => {
        currentWeekStart = new Date(currentWeekStart);
        currentWeekStart.setDate(currentWeekStart.getDate() + 7);
        renderCalendar();
    });

    $("#sp-regenerate-plan").addEventListener("click", () => {
        const weekKey = currentWeekStart.toISOString().split("T")[0];
        // Preserve completions from existing plan
        const existing = state.weeklyPlans.find(p => p.weekStart === weekKey);
        if (existing) {
            generateWeeklyPlan(currentWeekStart);
        } else {
            generateWeeklyPlan(currentWeekStart);
        }
        renderCalendar();
        renderDashboard();
    });

    // ---------- Dashboard ----------
    function renderDashboard() {
        if (!state.onboarding) return;

        const continueCard = $("#sp-continue-card");
        const continueButton = $("#sp-continue-button");
        const continueDescription = $("#sp-continue-description");
        if (continueCard && continueButton && continueDescription) {
            const current = state.currentAssignment;
            if (current) {
                continueDescription.textContent = `Assignment ${current.id} · question ${current.questionIndex + 1}`;
                continueButton.onclick = function () {
                    if (current.test && current.module) {
                        const resumeUrl = new URL("practice-test.html", window.location.href);
                        resumeUrl.searchParams.set("assignment", current.id);
                        window.location.href = resumeUrl.href;
                        return;
                    }
                    const plan = state.weeklyPlans
                        .flatMap(p => p.activities || [])
                        .find(a => a.id === current.id);
                    if (plan) {
                        const resumeUrl = new URL(plan.resourceUrl, window.location.href);
                        if (current.questionId) resumeUrl.searchParams.set("qid", current.questionId);
                        window.location.href = resumeUrl.href;
                    } else {
                        const resumeUrl = new URL("reading-practice.html", window.location.href);
                        if (current.questionId) resumeUrl.searchParams.set("qid", current.questionId);
                        window.location.href = resumeUrl.href;
                    }
                };
            } else {
                continueDescription.textContent = "Start a practice activity from your weekly plan.";
                continueButton.onclick = function () { showView("calendar"); };
            }
        }

        let totalCompleted = 0;
        let totalActivities = 0;
        let totalMinutes = 0;
        let questionsAttempted = 0;
        let correctAnswers = 0;
        let totalStudyTime = 0;

        // Activity stats
        Object.values(state.activityCompletions).forEach(c => { if (c) totalCompleted++; });
        state.weeklyPlans.forEach(p => {
            totalActivities += p.activities.length;
            p.activities.forEach(a => {
                const estimatedMinutes = getEstimatedMinutes(a);
                totalMinutes += estimatedMinutes;
                if (state.activityCompletions[a.id]) totalStudyTime += estimatedMinutes;
            });
        });

        // Question stats
        Object.values(state.questionAttempts).forEach(a => {
            questionsAttempted++;
            if (a.correct) correctAnswers++;
        });

        const weeklyPct = totalActivities > 0 ? Math.round((totalCompleted / totalActivities) * 100) : 0;
        const accuracy = questionsAttempted > 0 ? Math.round((correctAnswers / questionsAttempted) * 100) : 0;
        const hours = Math.floor(totalStudyTime / 60);
        const mins = totalStudyTime % 60;

        $("#sp-stat-total-completed").textContent = totalCompleted;
        $("#sp-stat-weekly-pct").textContent = weeklyPct + "%";
        $("#sp-stat-questions-attempted").textContent = questionsAttempted;
        $("#sp-stat-overall-accuracy").textContent = accuracy + "%";
        $("#sp-stat-study-time").textContent = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
        $("#sp-stat-streak").textContent = state.studyStreak.count || 0;

        // Incorrect awaiting review
        const incorrectTotal = state.mistakes.length;
        $("#sp-stat-incorrect-review").textContent = incorrectTotal;

        // Topic accuracy
        const topicList = $("#sp-topic-accuracy-list");
        const emptyMsg = $("#sp-topic-accuracy-empty");
        topicList.innerHTML = "";

        let hasData = false;
        TOPICS.forEach(topic => {
            const attempts = Object.values(state.questionAttempts).filter(a => a.topic === topic);
            if (attempts.length === 0) return;
            hasData = true;
            const correct = attempts.filter(a => a.correct).length;
            const pct = Math.round((correct / attempts.length) * 100);
            const row = document.createElement("div");
            row.className = "sp-topic-row";
            row.innerHTML = `
                <span class="sp-topic-name">${escapeHtml(topic)}</span>
                <div class="sp-topic-bar"><div class="sp-topic-fill" style="width:${pct}%"></div></div>
                <span class="sp-topic-pct">${pct}%</span>
            `;
            topicList.appendChild(row);
        });
        emptyMsg.style.display = hasData ? "none" : "block";

        // Mistake list
        const mistakeList = $("#sp-mistake-list");
        const mistakeEmpty = $("#sp-mistake-empty");
        mistakeList.innerHTML = "";
        const recentMistakes = state.mistakes.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);
        if (recentMistakes.length === 0) {
            mistakeEmpty.style.display = "block";
        } else {
            mistakeEmpty.style.display = "none";
            recentMistakes.forEach(m => {
                const item = document.createElement("div");
                item.className = "sp-mistake-item";
                item.innerHTML = `
                    <div class="sp-mistake-info">
                        <div>${escapeHtml(m.topic)}</div>
                        <div class="sp-mistake-id">${escapeHtml(m.id)}</div>
                    </div>
                    <span class="sp-mistake-status ${m.mastered ? "correct" : "wrong"}">${m.mastered ? "Mastered" : "Incorrect"}</span>
                    <button class="sp-btn sp-btn-outline sp-mastery-btn" type="button" data-id="${escapeHtml(m.id)}">${m.mastered ? "Mark Reviewing" : "Mark Mastered"}</button>
                `;
                const masteryButton = item.querySelector(".sp-mastery-btn");
                masteryButton.addEventListener("click", () => {
                    const mistake = state.mistakes.find(x => x.id === m.id);
                    if (mistake) {
                        mistake.mastered = !mistake.mastered;
                        saveState();
                        renderDashboard();
                        toast(mistake.mastered ? "Mistake marked mastered" : "Mistake moved back to review");
                    }
                });
                mistakeList.appendChild(item);
            });
        }
    }

    // ---------- Student Passport ----------
    function passportStatus() {
        const status = $("#sp-passport-status");
        if (!status) return;
        status.innerHTML = `
            <strong>Student ID:</strong> ${escapeHtml(state.studentId || "Not created yet")}<br>
            <strong>Local data:</strong> Saved automatically in this browser<br>
            <strong>Last saved:</strong> ${state.settings && state.settings.lastSavedAt ? escapeHtml(new Date(state.settings.lastSavedAt).toLocaleString()) : "Not yet recorded"}
        `;
    }

    $("#sp-export-passport").addEventListener("click", () => {
        try {
            saveState();
            const passport = window.WoodpeckerLearningCore.buildPassport(window.WoodpeckerLearningCore.readSnapshot());
            window.WoodpeckerLearningCore.downloadPassport(passport);
            passportStatus();
            toast("Student Passport downloaded");
        } catch (error) {
            console.error("Could not export Student Passport:", error);
            toast(error.message);
        }
    });

    $("#sp-import-passport").addEventListener("click", () => {
        $("#sp-passport-file").value = "";
        $("#sp-passport-file").click();
    });

    $("#sp-passport-file").addEventListener("change", async event => {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        try {
            const passport = JSON.parse(await file.text());
            const validationError = window.WoodpeckerLearningCore.validatePassport(passport);
            if (validationError) throw new Error(validationError);
            if (!window.confirm("Restore this Student Passport? Existing progress can be replaced or merged on the Student Passport page. Continue?")) return;
            const merge = window.confirm("Choose OK to merge progress. Choose Cancel to replace local progress.");
            window.WoodpeckerLearningCore.importPassport(passport, merge ? "merge" : "replace");
            location.reload();
        } catch (error) {
            console.error("Could not import Student Passport:", error);
            toast(`Passport import failed: ${error.message}`);
        }
    });

    // ---------- Settings / Reset ----------
    $("#sp-reset-data").addEventListener("click", () => {
        modal("Reset All Planner Data",
            "This will clear your study plan, progress, question history, and completion status. This cannot be undone. Progress is stored only in this browser.",
            () => {
                localStorage.removeItem(window.WoodpeckerLearningCore.STORAGE_KEY);
                localStorage.removeItem(STORAGE_KEY);
                localStorage.removeItem("woodpeckerSatReadingPractice.v1");
                localStorage.removeItem("woodpeckerSatPracticeTest.v1");
                location.reload();
            }
        );
    });

    $("#sp-modal-cancel").addEventListener("click", () => {
        $("#sp-modal-overlay").classList.remove("open");
    });

    $("#sp-modal-overlay").addEventListener("click", (e) => {
        if (e.target === $("#sp-modal-overlay")) {
            $("#sp-modal-overlay").classList.remove("open");
        }
    });

    // ---------- Utility ----------
    function escapeHtml(text) {
        const div = document.createElement("div");
        div.textContent = text;
        return div.innerHTML;
    }

    // ---------- Init ----------
    loadQuestions().then(() => {
        initOnboarding();
        passportStatus();
    });
})();