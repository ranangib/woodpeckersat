"use strict";

(function () {
    const core = window.WoodpeckerLearningCore;
    const $ = selector => document.querySelector(selector);
    const status = $("#passport-status");
    let pendingPassport = null;
    let currentSnapshot = null;

    function setStatus(message, isError) {
        status.textContent = message;
        status.classList.toggle("error", Boolean(isError));
    }

    function formatDate(value) {
        if (!value) return "No saved activity yet";
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "No saved activity yet" : date.toLocaleString();
    }

    function hasProgress(snapshot) {
        const planner = snapshot.plannerState || {};
        const reading = snapshot.readingPractice || {};
        const tests = snapshot.practiceTests || {};
        return Boolean(
            planner.onboarding ||
            (planner.weeklyPlans || []).length ||
            Object.keys(reading.answers || {}).length ||
            (reading.bookmarks || []).length ||
            (planner.mistakes || []).length ||
            (planner.bookmarkedQuestions || []).length ||
            Object.values(planner.activityCompletions || {}).some(Boolean) ||
            Object.keys(tests.results || {}).length ||
            Object.keys(tests.progress && tests.progress.moduleAnswers || {}).length
        );
    }

    function render() {
        const snapshot = currentSnapshot;
        const planner = snapshot.plannerState || {};
        const reading = snapshot.readingPractice || {};
        const tests = snapshot.practiceTests || {};
        const current = planner.currentAssignment;
        const assignments = (planner.weeklyPlans || []).flatMap(plan => plan.activities || []);
        const completedAssignments = assignments.filter(activity =>
            Boolean(planner.activityCompletions && planner.activityCompletions[activity.id])
        ).length;
        const questionIds = new Set([
            ...Object.keys(reading.answers || {}),
            ...Object.keys(tests.progress && tests.progress.moduleAnswers || {}).flatMap(moduleKey => {
                const answers = tests.progress.moduleAnswers[moduleKey] || {};
                return Object.keys(answers);
            })
        ]);
        $("#passport-student-id").textContent = snapshot.studentId;
        $("#passport-last-saved").textContent = formatDate(snapshot.updatedAt || planner.settings && planner.settings.lastSavedAt);
        $("#passport-current-activity").textContent = current
            ? `${current.id} — ${current.questionId ? `question ${current.questionId}` : current.test ? `Test ${current.test}, module ${current.module}, question ${current.questionIndex + 1}` : "in progress"}`
            : tests.progress && tests.progress.active
                ? `Test ${tests.progress.currentTest}, module ${tests.progress.currentModule}, question ${tests.progress.currentQuestionId || tests.progress.currentIndex + 1}`
                : reading.currentQuestionId
                    ? `Question library — ${reading.currentQuestionId}`
                    : "No activity in progress";
        $("#passport-attempted").textContent = questionIds.size.toLocaleString();
        $("#passport-assignments").textContent = completedAssignments.toLocaleString();
        $("#passport-tests").textContent = Object.keys(tests.results || {}).length.toLocaleString();
        $("#passport-mistakes").textContent = (planner.mistakes || []).length.toLocaleString();
    }

    function refresh() {
        try {
            currentSnapshot = core.readSnapshot();
            render();
        } catch (error) {
            setStatus(error.message, true);
        }
    }

    function download() {
        try {
            currentSnapshot = core.readSnapshot();
            const passport = core.buildPassport(currentSnapshot);
            core.downloadPassport(passport);
            setStatus(`Passport downloaded at ${new Date(passport.exportedAt).toLocaleString()}. Keep the JSON file somewhere safe to move progress to another device.`);
            render();
        } catch (error) {
            setStatus(error.message, true);
        }
    }

    function finishImport(mode) {
        try {
            const restored = core.importPassport(pendingPassport, mode);
            pendingPassport = null;
            sessionStorage.setItem("woodpeckerPassportSession", restored.studentId);
            $("#passport-conflict").hidden = true;
            currentSnapshot = restored;
            render();
            setStatus("Passport restored successfully. Your plan, answer history, current position, bookmarks, mistakes, and test progress are ready to continue.", false);
        } catch (error) {
            pendingPassport = null;
            $("#passport-conflict").hidden = true;
            setStatus(error.message, true);
        }
    }

    $("#passport-download").addEventListener("click", download);
    $("#passport-import").addEventListener("click", () => {
        $("#passport-file").value = "";
        $("#passport-file").click();
    });

    $("#passport-file").addEventListener("change", async event => {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        if (file.size > 10 * 1024 * 1024) {
            setStatus("This passport is larger than 10 MB and was not imported.", true);
            return;
        }
        try {
            const passport = JSON.parse(await file.text());
            const validationError = core.validatePassport(passport);
            if (validationError) throw new Error(validationError);
            pendingPassport = passport;
            currentSnapshot = core.readSnapshot();
            if (hasProgress(currentSnapshot)) {
                $("#passport-conflict").hidden = false;
                $("#passport-replace").focus();
                setStatus("Choose whether to replace, merge, or keep the progress already in this browser.");
            } else {
                finishImport("replace");
            }
        } catch (error) {
            pendingPassport = null;
            setStatus(`Passport import failed: ${error.message}`, true);
        }
    });

    $("#passport-replace").addEventListener("click", () => finishImport("replace"));
    $("#passport-merge").addEventListener("click", () => finishImport("merge"));
    $("#passport-cancel").addEventListener("click", () => {
        pendingPassport = null;
        $("#passport-conflict").hidden = true;
        setStatus("Import canceled. Existing local progress was not changed.");
    });

    window.addEventListener("woodpecker-progress-updated", refresh);
    window.addEventListener("storage", event => {
        if (event.key === core.STORAGE_KEY) refresh();
    });
    refresh();
})();
