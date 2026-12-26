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
            calendar: ["Your Weekly Study Plan", "Check off activities as you complete them. The checkbox is controlled by you."],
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
                if (state.onboarding) {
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
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                if (!state.studentId && window.WoodpeckerLearningCore) {
                    state.studentId = window.WoodpeckerLearningCore.createStudentId();
                }
                return;
            }
            const saved = JSON.parse(raw);
            if (!saved || saved.version !== STORAGE_VERSION) return;
            state = saved;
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
        }
    }

    function saveState() {
        try {
            if (!state.settings) state.settings = {};
            state.settings.lastSavedAt = new Date().toISOString();
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
            showView("calendar");
        });

        renderOnboardingStep();
        validateOnboarding();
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
            createdAt: new Date().toISOString()
        };
        saveState();

        if (takeDiagnostic) {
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
            "Central Ideas and Details", "Command of Evidence (Textual)", "Inferences",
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
        const existingCompletions = existingPlan ? existingPlan.activities.reduce((acc, a) => { acc[a.id] = a.completed; return acc; }, {}) : {};

        const onboarding = state.onboarding;
        const hoursPerWeek = onboarding.hoursPerWeek;
        const studyDays = onboarding.studyDays;
        const durationPerDay = onboarding.durationPerDay;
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
        const minutesPerDay = durationPerDay;
        const dailyMinutesMap = {};
        studyDays.forEach(day => dailyMinutesMap[day] = minutesPerDay);

        // Build activities
        const activities = [];
        let remainingMinutes = totalMinutes;

        // Activity type: Full Practice Test (every 2 weeks, max 1 per week)
        const weekNumber = Math.floor((weekStart - new Date(state.onboarding.createdAt || now)) / (7 * 86400 * 1000));
        const scheduleTest = weekNumber % 2 === 0 && remainingMinutes >= 65;

        if (scheduleTest && remainingMinutes >= 65) {
            activities.push({
                id: `act-${weekKey}-test`,
                day: studyDays[0],
                type: "Full Practice Test",
                title: "Full SAT Reading & Writing Practice Test",
                description: "Take a full-length digital practice test (Module 1 + Module 2) to measure progress.",
                topic: "Full Test",
                estimatedTime: 65,
                questionCount: 54,
                difficulty: "Mixed",
                resourceUrl: "practice-test.html",
                completed: existingCompletions[`act-${weekKey}-test`] || false,
                questionIds: []
            });
            remainingMinutes -= 65;
        }

        // Mistake Review (prioritize incorrect questions)
        const incorrectQuestions = state.mistakes.filter(m => state.activityCompletions[m.id + "-review"] !== true);
        if (incorrectQuestions.length > 0 && remainingMinutes >= 15) {
            const reviewCount = Math.min(incorrectQuestions.length, Math.ceil(remainingMinutes / 3));
            const reviewMinutes = Math.min(reviewCount * 3, remainingMinutes);
            activities.push({
                id: `act-${weekKey}-review`,
                day: studyDays[studyDays.length - 1] || studyDays[0],
                type: "Mistake Review",
                title: "Review Incorrect Questions",
                description: `Re-attempt ${reviewCount} previously incorrect questions from your mistake history.`,
                topic: "Mixed",
                estimatedTime: reviewMinutes,
                questionCount: reviewCount,
                difficulty: "Mixed",
                resourceUrl: "reading-practice.html",
                completed: existingCompletions[`act-${weekKey}-review`] || false,
                questionIds: incorrectQuestions.slice(0, reviewCount).map(m => m.id)
            });
            remainingMinutes -= reviewMinutes;
        }

        // Targeted Practice for weakest topics
        const sortedTopics = [...TOPICS].sort((a, b) => topicPriority[b] - topicPriority[a]);
        const targetedSlots = Math.min(3, studyDays.length);
        for (let i = 0; i < targetedSlots && remainingMinutes >= 20; i++) {
            const topic = sortedTopics[i];
            if (!topic || topicPriority[topic] <= 1) continue;
            const pool = (questionsBySkill[topic] || []).filter(q => {
                const attempt = state.questionAttempts[q.id];
                if (!attempt) return true;
                return !(attempt.attempts >= 3 && attempt.correct);
            });
            if (pool.length === 0) continue;
            const questionCount = Math.min(Math.floor(remainingMinutes / 2), pool.length, 10);
            if (questionCount < 3) continue;
            const estTime = Math.min(questionCount * 2, remainingMinutes);
            const selected = pool.slice().sort((a, b) => a.id.localeCompare(b.id));
            const start = Math.abs(topic.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) + weekKey.length) % Math.max(1, selected.length);
            const selectedIds = [];
            for (let n = 0; n < questionCount; n++) selectedIds.push(selected[(start + n) % selected.length].id);
            activities.push({
                id: `act-${weekKey}-targeted-${i}`,
                day: studyDays[i % studyDays.length],
                type: "Targeted Practice",
                title: `Targeted Practice: ${topic}`,
                description: `Practice ${questionCount} questions focused on ${topic} (${TOPIC_DOMAINS[topic]}).`,
                topic: topic,
                estimatedTime: estTime,
                questionCount: questionCount,
                difficulty: "Medium",
                resourceUrl: `reading-practice.html?assignment=${encodeURIComponent(`act-${weekKey}-targeted-${i}`)}&ids=${encodeURIComponent(selectedIds.join(","))}&domain=${encodeURIComponent(TOPIC_DOMAINS[topic])}`,
                completed: existingCompletions[`act-${weekKey}-targeted-${i}`] || false,
                questionIds: selectedIds
            });
            remainingMinutes -= estTime;
        }

        // Mixed Practice
        if (remainingMinutes >= 20) {
            const mixedCount = Math.min(Math.floor(remainingMinutes / 3), 8);
            if (mixedCount >= 4) {
                const mixedIds = allQuestions
                    .slice()
                    .sort((a, b) => a.id.localeCompare(b.id))
                    .filter(q => !(state.questionAttempts[q.id] && state.questionAttempts[q.id].attempts >= 3 && state.questionAttempts[q.id].correct))
                    .slice(0, mixedCount * 3)
                    .filter((q, i) => i % 2 === 0)
                    .slice(0, mixedCount)
                    .map(q => q.id);
                activities.push({
                    id: `act-${weekKey}-mixed`,
                    day: studyDays[Math.floor(studyDays.length / 2)],
                    type: "Mixed Practice",
                    title: "Mixed Practice Session",
                    description: `Practice ${mixedCount} questions across multiple SAT Reading & Writing topics.`,
                    topic: "Mixed",
                    estimatedTime: Math.min(mixedCount * 3, remainingMinutes),
                    questionCount: mixedCount,
                    difficulty: "Mixed",
                    resourceUrl: `reading-practice.html?assignment=${encodeURIComponent(`act-${weekKey}-mixed`)}&ids=${encodeURIComponent(mixedIds.join(","))}`,
                    completed: existingCompletions[`act-${weekKey}-mixed`] || false,
                    questionIds: mixedIds
                });
                remainingMinutes -= Math.min(mixedCount * 3, remainingMinutes);
            }
        }

        // Timed Practice
        if (remainingMinutes >= 25) {
            const timedCount = Math.min(Math.floor(remainingMinutes / 2), 10);
            const timedIds = allQuestions
                .slice()
                .sort((a, b) => a.id.localeCompare(b.id))
                .filter(q => !(state.questionAttempts[q.id] && state.questionAttempts[q.id].attempts >= 3 && state.questionAttempts[q.id].correct))
                .slice(timedCount, timedCount * 3)
                .slice(0, timedCount)
                .map(q => q.id);
            activities.push({
                id: `act-${weekKey}-timed`,
                day: studyDays[studyDays.length - 1] || studyDays[0],
                type: "Timed Practice",
                title: "Timed Practice Set",
                description: `Practice ${timedCount} questions under timed conditions to improve pacing.`,
                topic: "Mixed",
                estimatedTime: Math.min(timedCount * 2, remainingMinutes),
                questionCount: timedCount,
                difficulty: "Mixed",
                resourceUrl: `reading-practice.html?assignment=${encodeURIComponent(`act-${weekKey}-timed`)}&ids=${encodeURIComponent(timedIds.join(","))}`,
                completed: existingCompletions[`act-${weekKey}-timed`] || false,
                questionIds: timedIds
            });
            remainingMinutes -= Math.min(timedCount * 2, remainingMinutes);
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
            totalEstimatedTime: activities.reduce((sum, a) => sum + a.estimatedTime, 0)
        };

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
                totalMinutes += a.estimatedTime;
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
                    const typeClass = `sp-type-${a.type.toLowerCase().replace(/\s+/g, '-')}`;
                    const el = document.createElement("div");
                    el.className = `sp-activity-card${completed ? " completed" : ""}`;
                    el.dataset.activityId = a.id;
                    el.innerHTML = `
                        <input type="checkbox" class="sp-activity-checkbox" ${completed ? "checked" : ""} aria-label="Mark ${a.title} as complete">
                        <div style="flex:1;">
                            <span class="sp-activity-title">${escapeHtml(a.title)}</span>
                            <div class="sp-activity-desc">${escapeHtml(a.description)}</div>
                            <div class="sp-activity-meta">
                                <span class="${typeClass}">${a.type}</span>
                                <span>${a.estimatedTime} min</span>
                                ${a.questionCount ? `<span>${a.questionCount} q</span>` : ""}
                                ${a.difficulty ? `<span>${a.difficulty}</span>` : ""}
                            </div>
                        </div>
                        <div class="sp-activity-actions">
                            <button class="sp-start-btn" data-url="${escapeHtml(a.resourceUrl)}">Start Activity</button>
                        </div>
                    `;

                    const cb = el.querySelector(".sp-activity-checkbox");
                    cb.addEventListener("click", function (e) {
                        e.stopPropagation();
                        toggleActivityCompletion(a.id, this.checked);
                    });

                    const startBtn = el.querySelector(".sp-start-btn");
                    startBtn.addEventListener("click", function (e) {
                        e.stopPropagation();
                        const url = this.dataset.url;
                        if (url) window.open(url, "_blank");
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

    function toggleActivityCompletion(activityId, checked) {
        if (!state.activityCompletions) state.activityCompletions = {};
        state.activityCompletions[activityId] = checked;
        saveState();
        renderCalendar();
        renderDashboard();

        // Update streak
        updateStreak();

        toast(checked ? "Activity marked complete" : "Activity marked incomplete");
    }

    function updateStreak() {
        const today = new Date().toISOString().split("T")[0];
        if (state.studyStreak.lastDate === today) return;
        if (state.studyStreak.lastDate) {
            const yesterday = new Date(Date.now() - 86400 * 1000).toISOString().split("T")[0];
            if (state.studyStreak.lastDate === yesterday) {
                state.studyStreak.count++;
            } else {
                state.studyStreak.count = 1;
            }
        } else {
            state.studyStreak.count = 1;
        }
        state.studyStreak.lastDate = today;
        saveState();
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
            const oldCompletions = {};
            existing.activities.forEach(a => { oldCompletions[a.id] = state.activityCompletions[a.id] || false; });
            // Clear activity completions for this week's activities so new ones start fresh
            existing.activities.forEach(a => { delete state.activityCompletions[a.id]; });
            // Restore completions where activity IDs match (unlikely after regen)
            generateWeeklyPlan(currentWeekStart);
            // Re-apply old completions if IDs match
            Object.keys(oldCompletions).forEach(id => {
                if (oldCompletions[id]) state.activityCompletions[id] = true;
            });
            saveState();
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
                    const plan = state.weeklyPlans
                        .flatMap(p => p.activities || [])
                        .find(a => a.id === current.id);
                    if (plan) {
                        window.location.href = plan.resourceUrl + `&qid=${encodeURIComponent(current.questionId)}`;
                    } else {
                        window.location.href = "reading-practice.html";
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
                totalMinutes += a.estimatedTime;
                if (state.activityCompletions[a.id]) totalStudyTime += a.estimatedTime;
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

    function collectPassportExtras() {
        let readingPractice = {};
        let practiceTestProgress = {};
        let practiceTestResults = {};
        try {
            readingPractice = JSON.parse(localStorage.getItem("woodpeckerSatReadingPractice.v1") || "{}");
        } catch (error) {
            console.warn("Could not include reading practice progress:", error);
        }
        try {
            const testState = JSON.parse(localStorage.getItem("woodpeckerSatPracticeTest.v1") || "{}");
            practiceTestProgress = testState.progress || {};
            practiceTestResults = testState.results || {};
        } catch (error) {
            console.warn("Could not include practice-test progress:", error);
        }
        return { readingPractice, practiceTestProgress, practiceTestResults };
    }

    function mergePassportData(localData, importedData) {
        const merged = JSON.parse(JSON.stringify(localData));
        ["mistakes", "bookmarkedQuestions", "masteredConcepts", "weeklyPlans"].forEach(key => {
            const localValue = Array.isArray(merged[key]) ? merged[key] : [];
            const importedValue = Array.isArray(importedData[key]) ? importedData[key] : [];
            const seen = new Set();
            merged[key] = localValue.concat(importedValue).filter(item => {
                const identity = typeof item === "string" ? item :
                    item && item.id ? `${item.id}` :
                    item && item.weekStart ? `week:${item.weekStart}` : JSON.stringify(item);
                if (seen.has(identity)) return false;
                seen.add(identity);
                return true;
            });
        });
        merged.questionAttempts = Object.assign({}, importedData.questionAttempts || {}, merged.questionAttempts || {});
        merged.activityCompletions = Object.assign({}, importedData.activityCompletions || {}, merged.activityCompletions || {});
        merged.studyStreak = merged.studyStreak || importedData.studyStreak || { lastDate: null, count: 0 };
        merged.diagnostic = merged.diagnostic && merged.diagnostic.completed ? merged.diagnostic : importedData.diagnostic;
        merged.onboarding = merged.onboarding || importedData.onboarding;
        merged.settings = Object.assign({}, importedData.settings || {}, merged.settings || {});
        merged.studentId = merged.studentId || importedData.studentId;
        return merged;
    }

    function applyPassport(passport, mergeMode) {
        const imported = passport.data;
        state = mergeMode ? mergePassportData(state, imported) : JSON.parse(JSON.stringify(imported));
        if (!state.studentId) state.studentId = passport.studentId;
        if (!state.settings) state.settings = {};
        if (!state.weeklyPlans) state.weeklyPlans = [];
        if (!state.questionAttempts) state.questionAttempts = {};
        if (!state.activityCompletions) state.activityCompletions = {};
        if (!state.mistakes) state.mistakes = [];
        if (!state.bookmarkedQuestions) state.bookmarkedQuestions = [];
        if (!state.masteredConcepts) state.masteredConcepts = [];

        if (passport.readingPractice) {
            localStorage.setItem("woodpeckerSatReadingPractice.v1", JSON.stringify(passport.readingPractice));
        }
        if (passport.practiceTestProgress || passport.practiceTestResults) {
            localStorage.setItem("woodpeckerSatPracticeTest.v1", JSON.stringify({
                progress: passport.practiceTestProgress || {},
                results: passport.practiceTestResults || {}
            }));
        }

        state.settings.lastSavedAt = new Date().toISOString();
        saveState();
        passportStatus();
        renderDashboard();
        renderCalendar();
        toast("Student Passport restored successfully");
    }

    $("#sp-export-passport").addEventListener("click", () => {
        state.settings = state.settings || {};
        state.settings.lastSavedAt = new Date().toISOString();
        saveState();
        const extras = collectPassportExtras();
        const passport = window.WoodpeckerLearningCore.exportPassport(state, extras);
        window.WoodpeckerLearningCore.downloadPassport(passport);
        passportStatus();
        toast("Student Passport downloaded");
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

            const localDiffers = JSON.stringify(state) !== JSON.stringify(passport.data);
            if (localDiffers) {
                $("#sp-modal-title").textContent = "Restore Student Passport?";
                $("#sp-modal-message").textContent =
                    "Local progress differs from this passport. Replace local progress, merge compatible data, or cancel.";
                $("#sp-modal-overlay").classList.add("open");
                $("#sp-modal-confirm").textContent = "Replace Local";
                $("#sp-modal-merge").style.display = "inline-block";
                $("#sp-modal-confirm").onclick = function () {
                    $("#sp-modal-overlay").classList.remove("open");
                    applyPassport(passport, false);
                };
                $("#sp-modal-merge").onclick = function () {
                    $("#sp-modal-overlay").classList.remove("open");
                    applyPassport(passport, true);
                };
                $("#sp-modal-cancel").onclick = function () {
                    $("#sp-modal-overlay").classList.remove("open");
                    $("#sp-modal-merge").style.display = "none";
                    toast("Passport restoration canceled");
                };
            } else {
                applyPassport(passport, false);
            }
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
                localStorage.removeItem(STORAGE_KEY);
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