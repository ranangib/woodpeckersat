"use strict";

(function (global) {
    const DATA_FILES = [
        "data/information_and_ideas_questions.json",
        "data/craft_and_structure_questions.json",
        "data/expression_of_ideas_questions.json",
        "data/standard_conventions.json"
    ];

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
        "Expression of Ideas": [
            "Rhetorical Synthesis",
            "Transitions"
        ],
        "Standard English Conventions": [
            "Boundaries",
            "Form, Structure, and Sense"
        ]
    };

    let cache = null;
    let cachePromise = null;

    function validateQuestion(question) {
        if (!question || typeof question !== "object") return "Question must be an object.";
        if (typeof question.id !== "string" || !question.id.trim()) return "Missing permanent question ID.";
        if (!Object.prototype.hasOwnProperty.call(DOMAIN_SKILLS, question.domain)) return "Missing or invalid domain.";
        if (!DOMAIN_SKILLS[question.domain].includes(question.skill)) return "Missing or invalid skill.";
        if (!["Easy", "Medium", "Hard"].includes(question.difficulty)) return "Missing or invalid difficulty.";
        if (typeof question.passage !== "string" || !question.passage.trim()) return "Missing passage.";
        if (typeof question.question !== "string" || !question.question.trim()) return "Missing question text.";
        if (!Array.isArray(question.options) || question.options.length !== 4 ||
            question.options.some(option => typeof option !== "string" || !option.trim())) return "Invalid answer choices.";
        if (!Number.isInteger(question.answerIndex) || question.answerIndex < 0 || question.answerIndex >= question.options.length) return "Invalid answer index.";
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
            const all = payloads.flat();
            const approved = [];
            const errors = [];
            const ids = new Set();

            all.forEach((question, index) => {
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
        }).finally(() => {
            cachePromise = null;
        });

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

        const shuffled = pool.slice();
        for (let i = shuffled.length - 1; i > 0; i--) {
            state ^= state << 13;
            state ^= state >>> 17;
            state ^= state << 5;
            const random = (state >>> 0) / 4294967296;
            const j = Math.floor(random * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }

        return typeof config.limit === "number"
            ? shuffled.slice(0, Math.max(0, config.limit))
            : shuffled;
    }

    function createStudentId() {
        if (global.crypto && typeof global.crypto.randomUUID === "function") return global.crypto.randomUUID();
        return "wps-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
    }

    function validatePassport(passport) {
        if (!passport || typeof passport !== "object") return "The uploaded file is not valid JSON data.";
        if (passport.product !== "WoodpeckerSAT Student Passport") return "This file is not a WoodpeckerSAT Student Passport.";
        if (passport.schemaVersion !== 1) return "This passport version is not supported.";
        if (typeof passport.studentId !== "string" || !passport.studentId) return "The passport is missing its student ID.";
        if (!passport.data || typeof passport.data !== "object") return "The passport is missing its student data.";
        return null;
    }

    function exportPassport(state, extra) {
        const passport = {
            product: "WoodpeckerSAT Student Passport",
            schemaVersion: 1,
            studentId: state.studentId || createStudentId(),
            exportedAt: new Date().toISOString(),
            data: state,
            practiceTestResults: extra && extra.practiceTestResults ? extra.practiceTestResults : {},
            practiceTestProgress: extra && extra.practiceTestProgress ? extra.practiceTestProgress : {},
            readingPractice: extra && extra.readingPractice ? extra.readingPractice : {}
        };
        state.studentId = passport.studentId;
        passport.data = state;
        return passport;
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

    global.WoodpeckerLearningCore = {
        DATA_FILES,
        DOMAIN_SKILLS,
        loadQuestions,
        validateQuestion,
        selectQuestions,
        createStudentId,
        validatePassport,
        exportPassport,
        downloadPassport
    };
})(window);
