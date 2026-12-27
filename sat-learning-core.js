"use strict";

(function (global) {
    const DATA_FILES = [
        "data/information_and_ideas_questions.json",
        "data/craft_and_structure_questions.json",
        "data/expression_of_ideas_questions.json",
        "data/standard_conventions.json"
    ];
    const STORAGE_KEY = "woodpeckerSatProgress.v1";
    const PLANNER_KEY = "woodpeckerSatStudyPlanner.v1";
    const READING_KEY = "woodpeckerSatReadingPractice.v1";
    const TEST_KEY = "woodpeckerSatPracticeTest.v1";
    const DOMAIN_SKILLS = {
        "Information and Ideas": [
            "Central Ideas and Details",
            "Command of Evidence (Textual)",
            "Command of Evidence (Quantitative)",
            "Inferences"
        ],
        "Craft and Structure": [
            "Words in Context",
            "Text Structure and Purpose",
            "Cross-Text Connections"
        ],
        "Expression of Ideas": ["Rhetorical Synthesis", "Transitions"],
        "Standard English Conventions": ["Boundaries", "Form, Structure, and Sense"]
    };

    let cache = null;
    let cachePromise = null;

    function parseStored(key) {
        try {
            const raw = global.localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (error) {
            throw new Error(`Saved progress in ${key} could not be read: ${error.message}`);
        }
    }

    function createStudentId() {
        if (global.crypto && typeof global.crypto.randomUUID === "function") return global.crypto.randomUUID();
        return "wps-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
    }

    function blankSnapshot() {
        return {
            product: "WoodpeckerSAT Student Progress",
            schemaVersion: 1,
            studentId: createStudentId(),
            profile: {},
            plannerState: null,
            readingPractice: { version: 1, answers: {}, currentQuestionId: "", currentIndex: 0, bookmarks: [] },
            practiceTests: { version: 1, progress: {}, results: {} },
            activityLog: [],
            updatedAt: new Date().toISOString()
        };
    }

    function emptyPlannerState(studentId) {
        return {
            version: 1,
            studentId,
            onboarding: null,
            diagnostic: { completed: false, topicAccuracy: {}, attempts: [] },
            mistakes: [],
            questionAttempts: {},
            weeklyPlans: [],
            activityCompletions: {},
            studyStreak: { lastDate: null, count: 0 },
            bookmarkedQuestions: [],
            masteredConcepts: [],
            currentAssignment: null,
            settings: { lastPlanWeek: null }
        };
    }

    function normalizeSnapshot(saved) {
        const base = blankSnapshot();
        if (!saved || typeof saved !== "object") return base;
        const snapshot = Object.assign(base, saved, {
            schemaVersion: 1,
            studentId: typeof saved.studentId === "string" && saved.studentId ? saved.studentId : base.studentId,
            profile: saved.profile && typeof saved.profile === "object" ? saved.profile : {},
            readingPractice: saved.readingPractice && typeof saved.readingPractice === "object"
                ? saved.readingPractice : base.readingPractice,
            practiceTests: saved.practiceTests && typeof saved.practiceTests === "object"
                ? saved.practiceTests : base.practiceTests,
            activityLog: Array.isArray(saved.activityLog) ? saved.activityLog : []
        });
        const progress = snapshot.practiceTests.progress || {};
        if (progress.active === undefined && progress.currentTest && progress.currentModule) progress.active = true;
        return snapshot;
    }

    function readSnapshot() {
        const stored = parseStored(STORAGE_KEY);
        if (stored) {
            const snapshot = normalizeSnapshot(stored);
            if (reconcileProgress(snapshot)) return writeSnapshot(snapshot);
            return snapshot;
        }

        const snapshot = blankSnapshot();
        snapshot.plannerState = parseStored(PLANNER_KEY);
        const reading = parseStored(READING_KEY);
        if (reading) snapshot.readingPractice = Object.assign(snapshot.readingPractice, reading);
        const tests = parseStored(TEST_KEY);
        if (tests) snapshot.practiceTests = Object.assign(snapshot.practiceTests, tests);
        const testProgress = snapshot.practiceTests.progress || {};
        if (testProgress.active === undefined && testProgress.currentTest && testProgress.currentModule) {
            testProgress.active = true;
        }
        if (snapshot.plannerState && snapshot.plannerState.studentId) {
            snapshot.studentId = snapshot.plannerState.studentId;
        }
        snapshot.profile = snapshot.plannerState && snapshot.plannerState.onboarding
            ? snapshot.plannerState.onboarding : {};
        reconcileProgress(snapshot);
        const migrated = writeSnapshot(snapshot);
        [PLANNER_KEY, READING_KEY, TEST_KEY].forEach(key => {
            try {
                global.localStorage.removeItem(key);
            } catch (error) {
                console.warn(`Could not remove migrated progress from ${key}:`, error);
            }
        });
        return migrated;
    }

    function reconcileProgress(snapshot) {
        const planner = snapshot.plannerState;
        if (!planner) return false;
        planner.activityCompletions = planner.activityCompletions || {};
        const answers = snapshot.readingPractice && snapshot.readingPractice.answers || {};
        let changed = false;
        (planner.weeklyPlans || []).forEach(plan => {
            (plan.activities || []).forEach(activity => {
                if (!planner.activityCompletions[activity.id] &&
                    Array.isArray(activity.questionIds) && activity.questionIds.length &&
                    activity.questionIds.every(id => Object.prototype.hasOwnProperty.call(answers, id))) {
                    planner.activityCompletions[activity.id] = true;
                    activity.completed = true;
                    changed = true;
                }
            });
        });
        const results = snapshot.practiceTests && snapshot.practiceTests.results || {};
        const completeTestIds = new Set(Object.keys(results).reduce((ids, key) => {
            const parts = key.split("-");
            if (parts.length === 2 && results[`${parts[0]}-1`] && results[`${parts[0]}-2`]) ids.push(parts[0]);
            return ids;
        }, []));
        if (completeTestIds.size) {
            const plannedTests = (planner.weeklyPlans || [])
                .flatMap(plan => plan.activities || [])
                .filter(activity => activity.type === "Full Practice Test");
            let completedCount = plannedTests.filter(activity => planner.activityCompletions[activity.id]).length;
            plannedTests.some(activity => {
                if (completedCount >= completeTestIds.size) return true;
                if (!planner.activityCompletions[activity.id]) {
                    planner.activityCompletions[activity.id] = true;
                    activity.completed = true;
                    completedCount++;
                    changed = true;
                }
                return false;
            });
        }
        return changed;
    }

    function writeSnapshot(snapshot) {
        const normalized = normalizeSnapshot(snapshot);
        normalized.updatedAt = new Date().toISOString();
        try {
            global.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        } catch (error) {
            throw new Error(`Progress could not be saved in this browser: ${error.message}`);
        }
        global.dispatchEvent(new CustomEvent("woodpecker-progress-updated", { detail: normalized }));
        return normalized;
    }

    function savePlannerState(plannerState) {
        const snapshot = readSnapshot();
        snapshot.plannerState = plannerState;
        if (plannerState && plannerState.onboarding) snapshot.profile = plannerState.onboarding;
        if (plannerState && plannerState.studentId) snapshot.studentId = plannerState.studentId;
        return writeSnapshot(snapshot);
    }

    function saveReadingPractice(readingPractice) {
        const snapshot = readSnapshot();
        snapshot.readingPractice = readingPractice;
        return writeSnapshot(snapshot);
    }

    function savePracticeTests(practiceTests) {
        const snapshot = readSnapshot();
        snapshot.practiceTests = practiceTests;
        const progress = practiceTests && practiceTests.progress || {};
        if (snapshot.plannerState && progress.currentTest && progress.currentModule) {
            const planner = snapshot.plannerState;
            const id = progress.assignmentId || `test-${progress.currentTest}-${progress.currentModule}`;
            if (progress.active) {
                planner.currentAssignment = {
                    id,
                    questionId: progress.currentQuestionId || "",
                    questionIndex: Number.isInteger(progress.currentIndex) ? progress.currentIndex : 0,
                    test: progress.currentTest,
                    module: progress.currentModule,
                    updatedAt: new Date().toISOString()
                };
            } else if (planner.currentAssignment && planner.currentAssignment.id === id) {
                planner.currentAssignment = null;
            }
        }
        const results = practiceTests && practiceTests.results || {};
        const doneTestIds = Object.keys(results).reduce((complete, key) => {
            const parts = key.split("-");
            if (parts.length === 2 && results[`${parts[0]}-1`] && results[`${parts[0]}-2`]) complete.push(parts[0]);
            return complete;
        }, []);
        const planner = snapshot.plannerState;
        if (planner && Array.isArray(planner.weeklyPlans) && doneTestIds.length) {
            planner.activityCompletions = planner.activityCompletions || {};
            const activities = planner.weeklyPlans
                .flatMap(plan => plan.activities || [])
                .filter(activity => activity.type === "Full Practice Test");
            let activity = activities.find(item => item.id === progress.assignmentId && !planner.activityCompletions[item.id])
                || activities.find(item => !planner.activityCompletions[item.id]);
            if (activity && !planner.activityCompletions[activity.id]) {
                planner.activityCompletions[activity.id] = true;
                activity.completed = true;
                if (planner.currentAssignment && planner.currentAssignment.id === activity.id) {
                    planner.currentAssignment = null;
                }
                appendActivityLog(snapshot, {
                    type: "assignment-completed",
                    assignmentId: activity.id,
                    timestamp: new Date().toISOString(),
                    source: "practice-test"
                });
            }
        }
        if (planner && Object.keys(results).length) updateStudyStreak(planner);
        return writeSnapshot(snapshot);
    }

    function saveReadingPosition(readingPractice, position) {
        const snapshot = readSnapshot();
        const previousReading = snapshot.readingPractice || {};
        snapshot.readingPractice = Object.assign({}, previousReading, readingPractice);
        snapshot.readingPractice.answers = Object.assign({}, previousReading.answers || {}, readingPractice.answers || {});
        snapshot.readingPractice.attemptDetails = Object.assign({}, previousReading.attemptDetails || {}, readingPractice.attemptDetails || {});
        snapshot.readingPractice.completedQuestionIds = Array.from(new Set(
            (previousReading.completedQuestionIds || []).concat(readingPractice.completedQuestionIds || [])
        ));
        if (position && position.assignmentId && snapshot.plannerState) {
            const planner = snapshot.plannerState;
            if (planner.activityCompletions && planner.activityCompletions[position.assignmentId]) {
                if (planner.currentAssignment && planner.currentAssignment.id === position.assignmentId) {
                    planner.currentAssignment = null;
                }
            } else {
                planner.currentAssignment = {
                    id: position.assignmentId,
                    questionId: position.questionId || "",
                    questionIndex: Number.isInteger(position.questionIndex) ? position.questionIndex : 0,
                    updatedAt: new Date().toISOString()
                };
            }
        }
        return writeSnapshot(snapshot);
    }

    function recordAnswer(attempt) {
        const snapshot = readSnapshot();
        const reading = snapshot.readingPractice;
        reading.answers = reading.answers || {};
        reading.answers[attempt.id] = attempt.selectedIndex;
        reading.completedQuestionIds = Array.from(new Set((reading.completedQuestionIds || []).concat(attempt.id)));
        reading.attemptDetails = reading.attemptDetails || {};
        reading.attemptDetails[attempt.id] = {
            selectedIndex: attempt.selectedIndex,
            correctIndex: attempt.correctIndex,
            correct: attempt.selectedIndex === attempt.correctIndex,
            topic: attempt.topic,
            domain: attempt.domain,
            difficulty: attempt.difficulty,
            elapsedSeconds: attempt.elapsedSeconds,
            assignmentId: attempt.assignmentId || null,
            timestamp: attempt.timestamp
        };

        const planner = snapshot.plannerState || emptyPlannerState(snapshot.studentId);
        snapshot.plannerState = planner;
        if (planner) {
            planner.questionAttempts = planner.questionAttempts || {};
            const previous = planner.questionAttempts[attempt.id] || { attempts: 0 };
            const correct = attempt.selectedIndex === attempt.correctIndex;
            planner.questionAttempts[attempt.id] = {
                topic: attempt.topic,
                domain: attempt.domain,
                difficulty: attempt.difficulty,
                correct,
                date: attempt.timestamp.split("T")[0],
                attempts: previous.attempts + 1,
                elapsedSeconds: attempt.elapsedSeconds,
                assignmentId: attempt.assignmentId || null,
                timestamp: attempt.timestamp
            };
            planner.mistakes = Array.isArray(planner.mistakes) ? planner.mistakes : [];
            if (!correct) {
                const oldMistake = planner.mistakes.find(item => item.id === attempt.id);
                const mistake = {
                    id: attempt.id,
                    topic: attempt.topic,
                    domain: attempt.domain,
                    difficulty: attempt.difficulty,
                    selectedIndex: attempt.selectedIndex,
                    correctIndex: attempt.correctIndex,
                    explanation: attempt.explanation || "",
                    date: attempt.timestamp.split("T")[0],
                    mastered: Boolean(oldMistake && oldMistake.mastered)
                };
                if (oldMistake) Object.assign(oldMistake, mistake);
                else planner.mistakes.push(mistake);
            }
            updateAssignmentCompletion(snapshot, attempt.assignmentId);
            planner.settings = planner.settings || {};
            planner.settings.lastSavedAt = attempt.timestamp;
            updateStudyStreak(planner, attempt.timestamp);
        }
        reading.updatedAt = attempt.timestamp;
        appendActivityLog(snapshot, { type: "question-answered", questionId: attempt.id, timestamp: attempt.timestamp });
        return writeSnapshot(snapshot);
    }

    function appendActivityLog(snapshot, event) {
        snapshot.activityLog = Array.isArray(snapshot.activityLog) ? snapshot.activityLog : [];
        snapshot.activityLog.push(event);
        if (snapshot.activityLog.length > 500) snapshot.activityLog.splice(0, snapshot.activityLog.length - 500);
    }

    function saveBookmark(questionId, isBookmarked) {
        const snapshot = readSnapshot();
        const reading = snapshot.readingPractice;
        const bookmarks = new Set(reading.bookmarks || []);
        if (isBookmarked) bookmarks.add(questionId);
        else bookmarks.delete(questionId);
        reading.bookmarks = Array.from(bookmarks);
        if (!snapshot.plannerState) snapshot.plannerState = emptyPlannerState(snapshot.studentId);
        snapshot.plannerState.bookmarkedQuestions = reading.bookmarks.slice();
        return writeSnapshot(snapshot);
    }

    function updateStudyStreak(planner, timestamp) {
        planner.studyStreak = planner.studyStreak || { lastDate: null, count: 0 };
        const today = (timestamp || new Date().toISOString()).split("T")[0];
        if (planner.studyStreak.lastDate === today) return;
        const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86400000).toISOString().split("T")[0];
        planner.studyStreak.count = planner.studyStreak.lastDate === yesterday
            ? planner.studyStreak.count + 1
            : 1;
        planner.studyStreak.lastDate = today;
    }

    function updateAssignmentCompletion(snapshot, assignmentId) {
        if (!assignmentId || !snapshot.plannerState) return;
        const planner = snapshot.plannerState;
        const activities = (planner.weeklyPlans || []).flatMap(plan => plan.activities || []);
        const activity = activities.find(item => item.id === assignmentId);
        if (!activity || !Array.isArray(activity.questionIds) || !activity.questionIds.length) return;
        const answers = snapshot.readingPractice.answers || {};
        if (activity.questionIds.every(id => Object.prototype.hasOwnProperty.call(answers, id))) {
            planner.activityCompletions = planner.activityCompletions || {};
            planner.activityCompletions[assignmentId] = true;
            activity.completed = true;
            if (planner.currentAssignment && planner.currentAssignment.id === assignmentId) {
                planner.currentAssignment = null;
            }
        }
    }

    function validateQuestion(question) {
        if (!question || typeof question !== "object") return "Question must be an object.";
        if (typeof question.id !== "string" || !question.id.trim()) return "Missing permanent question ID.";
        if (!Object.prototype.hasOwnProperty.call(DOMAIN_SKILLS, question.domain)) return "Missing or invalid domain.";
        if (!DOMAIN_SKILLS[question.domain].includes(question.skill)) return "Missing or invalid skill.";
        if (!["Easy", "Medium", "Hard"].includes(question.difficulty)) return "Missing or invalid difficulty.";
        if (typeof question.passage !== "string" || !question.passage.trim()) return "Missing passage.";
        if (typeof question.question !== "string" || !question.question.trim()) return "Missing question text.";
        if (!Array.isArray(question.options) || question.options.length !== 4 ||
            question.options.some(option => typeof option !== "string" || option.length === 0)) return "Invalid answer choices.";
        if (!Number.isInteger(question.answerIndex) || question.answerIndex < 0 ||
            question.answerIndex >= question.options.length) return "Invalid answer index.";
        if (typeof question.explanationText !== "string" || !question.explanationText.trim()) return "Missing explanation.";
        return null;
    }

    async function loadQuestions(options) {
        if (!options || options.refresh !== true) {
            if (cache) return cache;
            if (cachePromise) return cachePromise;
        }
        cachePromise = Promise.all(DATA_FILES.map(async file => {
            const response = await fetch(file);
            if (!response.ok) throw new Error(`${file} returned HTTP ${response.status}.`);
            const payload = await response.json();
            if (!Array.isArray(payload)) throw new Error(`${file} must contain a JSON array.`);
            return payload;
        })).then(payloads => {
            const approved = [];
            const errors = [];
            const ids = new Set();
            payloads.flat().forEach((question, index) => {
                if (!question || question.status !== "approved") return;
                const error = validateQuestion(question);
                if (error) {
                    errors.push({ id: question.id || `item-${index + 1}`, error });
                    return;
                }
                if (ids.has(question.id)) {
                    errors.push({ id: question.id, error: "Duplicate permanent question ID." });
                    return;
                }
                ids.add(question.id);
                approved.push(question);
            });
            cache = { questions: approved, errors, byId: new Map(approved.map(q => [q.id, q])) };
            return cache;
        }).finally(() => { cachePromise = null; });
        return cachePromise;
    }

    function selectQuestions(filters) {
        if (!cache) throw new Error("Questions have not been loaded.");
        const config = filters || {};
        let pool = cache.questions.slice();
        if (config.domain) pool = pool.filter(q => q.domain === config.domain);
        if (config.skill) pool = pool.filter(q => q.skill === config.skill);
        if (config.difficulty) pool = pool.filter(q => q.difficulty === config.difficulty);
        if (config.ids) {
            const ids = new Set(config.ids);
            pool = pool.filter(q => ids.has(q.id));
        }
        if (config.excludeIds) {
            const excluded = new Set(config.excludeIds);
            pool = pool.filter(q => !excluded.has(q.id));
        }
        let seed = String(config.seed || "");
        let state = 2166136261;
        for (let i = 0; i < seed.length; i++) {
            state ^= seed.charCodeAt(i);
            state = Math.imul(state, 16777619);
        }
        for (let i = pool.length - 1; i > 0; i--) {
            state ^= state << 13;
            state ^= state >>> 17;
            state ^= state << 5;
            const j = Math.floor((state >>> 0) / 4294967296 * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        return typeof config.limit === "number" ? pool.slice(0, Math.max(0, config.limit)) : pool;
    }

    function validatePassport(passport) {
        if (!passport || typeof passport !== "object") return "The selected file is not valid passport data.";
        if (passport.product !== "WoodpeckerSAT Student Passport") return "This file is not a WoodpeckerSAT Student Passport.";
        if (passport.schemaVersion !== 1) return "This passport version is not supported.";
        if (typeof passport.studentId !== "string" || !passport.studentId) return "The passport is missing its student identifier.";
        if (!passport.data || typeof passport.data !== "object" || Array.isArray(passport.data)) return "The passport is missing saved progress.";
        const data = passport.data;
        const isRecord = value => Boolean(value && typeof value === "object" && !Array.isArray(value));
        const isCurrentSnapshot = data.product === "WoodpeckerSAT Student Progress" && data.schemaVersion === 1;
        const isLegacyPlanner = data.version === 1 && !data.plannerState;
        if (!isCurrentSnapshot && !isLegacyPlanner) return "The passport's saved-progress structure is not supported.";
        const planner = data.plannerState || data;
        if (data.plannerState !== null && data.plannerState !== undefined && !isRecord(data.plannerState)) {
            return "The passport's study-plan data is malformed.";
        }
        if (planner.weeklyPlans !== undefined && !Array.isArray(planner.weeklyPlans)) return "The passport's weekly schedule is malformed.";
        if (planner.mistakes !== undefined && !Array.isArray(planner.mistakes)) return "The passport's mistake history is malformed.";
        if (planner.questionAttempts !== undefined && !isRecord(planner.questionAttempts)) return "The passport's question analytics are malformed.";
        if (planner.activityCompletions !== undefined && !isRecord(planner.activityCompletions)) return "The passport's assignment completion data is malformed.";
        if (planner.weeklyPlans && planner.weeklyPlans.some(plan =>
            !isRecord(plan) || !Array.isArray(plan.activities) ||
            plan.activities.some(activity => !isRecord(activity) || typeof activity.id !== "string")
        )) return "The passport contains an invalid weekly assignment.";
        const reading = data.readingPractice || passport.readingPractice;
        if (reading && (!isRecord(reading) || reading.answers !== undefined && !isRecord(reading.answers) ||
            reading.bookmarks !== undefined && !Array.isArray(reading.bookmarks))) {
            return "The passport's question progress is malformed.";
        }
        if (reading && reading.answers && Object.entries(reading.answers).some(([id, answer]) =>
            !id || !Number.isInteger(answer) || answer < 0 || answer > 3
        )) return "The passport contains an invalid saved answer.";
        const tests = data.practiceTests;
        if (tests && (!isRecord(tests) || tests.progress !== undefined && !isRecord(tests.progress) ||
            tests.results !== undefined && !isRecord(tests.results))) {
            return "The passport's practice-test progress is malformed.";
        }
        if (data.studentId && data.studentId !== passport.studentId) return "The passport identifier does not match its saved data.";
        return null;
    }

    function passportToSnapshot(passport) {
        if (passport.data.plannerState || passport.data.readingPractice || passport.data.practiceTests) {
            const snapshot = normalizeSnapshot(passport.data);
            const progress = snapshot.practiceTests.progress || {};
            if (progress.active === undefined && progress.currentTest && progress.currentModule) progress.active = true;
            return snapshot;
        }
        const legacyPlanner = passport.data;
        const snapshot = blankSnapshot();
        snapshot.studentId = passport.studentId;
        snapshot.plannerState = legacyPlanner;
        snapshot.profile = legacyPlanner.onboarding || {};
        snapshot.readingPractice = passport.readingPractice || { version: 1, answers: {}, bookmarks: [] };
        snapshot.practiceTests = {
            version: 1,
            progress: passport.practiceTestProgress || {},
            results: passport.practiceTestResults || {}
        };
        if (snapshot.practiceTests.progress.currentTest && snapshot.practiceTests.progress.currentModule) {
            snapshot.practiceTests.progress.active = true;
        }
        return snapshot;
    }

    function mergeSnapshots(current, incoming) {
        const merged = normalizeSnapshot(current);
        const source = normalizeSnapshot(incoming);
        const planner = Object.assign({}, source.plannerState || {}, merged.plannerState || {});
        if (source.plannerState && merged.plannerState) {
            const left = source.plannerState;
            const right = merged.plannerState;
            ["questionAttempts", "activityCompletions"].forEach(key => {
                planner[key] = Object.assign({}, left[key] || {}, right[key] || {});
            });
            ["mistakes", "masteredConcepts", "bookmarkedQuestions", "weeklyPlans"].forEach(key => {
                let items = (left[key] || []).concat(right[key] || []);
                if (key === "weeklyPlans") {
                    const byWeek = new Map();
                    items.forEach(plan => {
                        const old = byWeek.get(plan.weekStart);
                        if (!old || Date.parse(plan.generatedAt || "") >= Date.parse(old.generatedAt || "")) {
                            byWeek.set(plan.weekStart, plan);
                        }
                    });
                    items = Array.from(byWeek.values());
                } else if (key === "mistakes") {
                    const byQuestion = new Map();
                    items.forEach(item => {
                        const old = byQuestion.get(item.id);
                        if (!old || Date.parse(item.date || "") >= Date.parse(old.date || "")) {
                            byQuestion.set(item.id, item);
                        }
                    });
                    items = Array.from(byQuestion.values());
                }
                const seen = new Set();
                planner[key] = items.filter(item => {
                    const id = typeof item === "string" ? item : item && (item.id || item.weekStart) || JSON.stringify(item);
                    if (seen.has(id)) return false;
                    seen.add(id);
                    return true;
                });
            });
            planner.onboarding = right.onboarding || left.onboarding;
        }
        merged.plannerState = planner;
        merged.profile = merged.profile && Object.keys(merged.profile).length ? merged.profile : source.profile;
        merged.readingPractice = Object.assign({}, source.readingPractice || {}, merged.readingPractice || {});
        merged.readingPractice.answers = Object.assign({}, source.readingPractice && source.readingPractice.answers || {},
            current.readingPractice && current.readingPractice.answers || {});
        merged.readingPractice.bookmarks = Array.from(new Set(
            (source.readingPractice.bookmarks || []).concat(current.readingPractice.bookmarks || [])
        ));
        merged.readingPractice.completedQuestionIds = Array.from(new Set(
            (source.readingPractice.completedQuestionIds || []).concat(current.readingPractice.completedQuestionIds || [])
        ));
        merged.practiceTests = Object.assign({}, source.practiceTests || {}, merged.practiceTests || {});
        merged.practiceTests.results = Object.assign({}, source.practiceTests && source.practiceTests.results || {},
            current.practiceTests && current.practiceTests.results || {});
        merged.practiceTests.progress = Object.assign({}, source.practiceTests && source.practiceTests.progress || {},
            current.practiceTests && current.practiceTests.progress || {});
        merged.practiceTests.progress.moduleAnswers = Object.assign(
            {},
            source.practiceTests && source.practiceTests.progress && source.practiceTests.progress.moduleAnswers || {},
            current.practiceTests && current.practiceTests.progress && current.practiceTests.progress.moduleAnswers || {}
        );
        merged.studentId = current.studentId || source.studentId;
        return merged;
    }

    function buildPassport(snapshot) {
        const data = normalizeSnapshot(snapshot);
        const planner = data.plannerState || {};
        const activities = (planner.weeklyPlans || []).flatMap(plan => plan.activities || []);
        const completedAssignments = activities.filter(item => planner.activityCompletions && planner.activityCompletions[item.id]);
        const incompleteAssignments = activities.filter(item => !(planner.activityCompletions && planner.activityCompletions[item.id]));
        const performance = {};
        Object.values(planner.questionAttempts || {}).forEach(attempt => {
            ["domain", "topic", "difficulty"].forEach(group => {
                const key = group === "topic" ? "skill" : group;
                if (!attempt[key]) return;
                const groupName = group === "topic" ? "skill" : group;
                performance[groupName] = performance[groupName] || {};
                const stats = performance[groupName][attempt[key]] || { attempted: 0, correct: 0 };
                stats.attempted++;
                if (attempt.correct) stats.correct++;
                stats.accuracy = Math.round(stats.correct / stats.attempted * 100);
                performance[groupName][attempt[key]] = stats;
            });
        });
        const weaknessClassifications = Object.entries(performance.skill || {})
            .filter(([, stats]) => stats.attempted >= 3)
            .map(([skill, stats]) => ({
                skill,
                classification: stats.accuracy < 60 ? "priority" : stats.accuracy < 75 ? "needs-practice" : "developing",
                ...stats
            }));
        const masteredTopics = Array.from(new Set(
            (planner.masteredConcepts || []).concat(
                (planner.mistakes || []).filter(mistake => mistake.mastered && mistake.topic).map(mistake => mistake.topic)
            )
        ));
        return {
            product: "WoodpeckerSAT Student Passport",
            schemaVersion: 1,
            studentId: data.studentId,
            exportedAt: new Date().toISOString(),
            profile: data.profile,
            studyPlan: planner,
            completedAssignments,
            incompleteAssignments,
            currentAssignment: planner.currentAssignment || (data.practiceTests.progress && data.practiceTests.progress.active
                ? {
                    id: data.practiceTests.progress.assignmentId || `test-${data.practiceTests.progress.currentTest}-${data.practiceTests.progress.currentModule}`,
                    test: data.practiceTests.progress.currentTest,
                    module: data.practiceTests.progress.currentModule,
                    questionId: data.practiceTests.progress.currentQuestionId,
                    questionIndex: data.practiceTests.progress.currentIndex
                }
                : null),
            currentQuestionId: data.readingPractice.currentQuestionId || null,
            currentQuestionIndex: Number.isInteger(data.readingPractice.currentIndex) ? data.readingPractice.currentIndex : 0,
            completedQuestionIds: data.readingPractice.completedQuestionIds || Object.keys(data.readingPractice.answers || {}),
            readingPractice: data.readingPractice,
            practiceTests: data.practiceTests,
            mistakes: planner.mistakes || [],
            bookmarks: planner.bookmarkedQuestions || data.readingPractice.bookmarks || [],
            topicPerformance: planner.questionAttempts || {},
            analytics: performance,
            weaknessClassifications,
            masteredTopics,
            activityLog: data.activityLog,
            data
        };
    }

    function downloadPassport(passport) {
        const blob = new Blob([JSON.stringify(passport, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `woodpeckersat-passport-${passport.studentId}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function importPassport(passport, mode) {
        const validationError = validatePassport(passport);
        if (validationError) throw new Error(validationError);
        const incoming = passportToSnapshot(passport);
        const current = readSnapshot();
        const result = mode === "merge" ? mergeSnapshots(current, incoming) : incoming;
        result.studentId = mode === "merge" ? current.studentId : passport.studentId;
        return writeSnapshot(result);
    }

    global.WoodpeckerLearningCore = {
        DATA_FILES,
        DOMAIN_SKILLS,
        STORAGE_KEY,
        loadQuestions,
        validateQuestion,
        selectQuestions,
        createStudentId,
        readSnapshot,
        writeSnapshot,
        savePlannerState,
        saveReadingPractice,
        saveReadingPosition,
        savePracticeTests,
        recordAnswer,
        saveBookmark,
        validatePassport,
        buildPassport,
        downloadPassport,
        importPassport
    };
})(window);
