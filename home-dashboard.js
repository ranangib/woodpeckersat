"use strict";

(function () {
    var core = window.WoodpeckerLearningCore;
    var container = document.getElementById("ws-home-dashboard");
    if (!container) return;

    function safeActivityUrl(value) {
        if (typeof value !== "string" || !value.trim()) return "/study-planner.html?view=calendar";
        try {
            var url = new URL(value, window.location.origin);
            if (url.origin !== window.location.origin || !/^https?:$/.test(url.protocol)) {
                return "/study-planner.html?view=calendar";
            }
            return url.pathname + url.search + url.hash;
        } catch (error) {
            return "/study-planner.html?view=calendar";
        }
    }

    function render() {
        try {
            var snapshot = core.readSnapshot();
            var planner = snapshot.plannerState || {};
            var plans = Array.isArray(planner.weeklyPlans) ? planner.weeklyPlans : [];
            var activities = plans.reduce(function (all, plan) {
                return all.concat(Array.isArray(plan.activities) ? plan.activities : []);
            }, []);
            var completions = planner.activityCompletions || {};
            var completed = activities.filter(function (activity) {
                return Boolean(completions[activity.id] || activity.completed);
            }).length;
            var readingAnswers = snapshot.readingPractice && snapshot.readingPractice.answers || {};
            var attempts = planner.questionAttempts || {};
            var answeredIds = new Set(Object.keys(readingAnswers).concat(Object.keys(attempts)));
            var testProgress = snapshot.practiceTests || {};
            var results = testProgress.results || {};
            var streak = planner.studyStreak && Number(planner.studyStreak.count) || 0;
            var today = new Date();

            document.getElementById("ws-home-date").textContent = "SAT  ·  " +
                today.toLocaleDateString(undefined, { month: "short", day: "numeric" }).toUpperCase();
            document.getElementById("ws-home-streak").textContent = streak + (streak === 1 ? " day" : " days");
            document.getElementById("ws-home-questions").textContent = answeredIds.size.toLocaleString();
            document.getElementById("ws-home-completed").textContent = completed.toLocaleString();
            document.getElementById("ws-home-tests").textContent = Object.keys(results).length.toLocaleString();

            if (snapshot.profile && typeof snapshot.profile.name === "string" && snapshot.profile.name.trim()) {
                document.getElementById("ws-home-title").textContent = snapshot.profile.name.trim() + "'s Study Plan";
            }

            var list = document.getElementById("ws-home-activities");
            list.replaceChildren();
            if (!activities.length) {
                var empty = document.createElement("p");
                empty.className = "ws-home-empty";
                empty.textContent = "Your weekly plan will appear here. Set up your goals and schedule to get started.";
                var createPlan = document.createElement("a");
                createPlan.className = "ws-home-create-plan";
                createPlan.href = "/study-planner.html";
                createPlan.textContent = planner.onboarding ? "Open your study planner" : "Create your study plan";
                list.append(empty, createPlan);
                return;
            }

            activities.slice(0, 5).forEach(function (activity) {
                var isComplete = Boolean(completions[activity.id] || activity.completed);
                var anchor = document.createElement("a");
                anchor.className = "ws-home-activity" + (isComplete ? " is-complete" : "");
                anchor.href = safeActivityUrl(activity.resourceUrl);

                var copy = document.createElement("span");
                copy.className = "ws-home-activity-copy";
                var title = document.createElement("strong");
                title.textContent = activity.title || "Study activity";
                var meta = document.createElement("span");
                var detail = [activity.type, activity.questionCount ? activity.questionCount + " questions" : ""]
                    .filter(Boolean).join(" · ");
                meta.textContent = detail || "Scheduled practice";
                copy.append(title, meta);

                var status = document.createElement("span");
                status.className = "ws-home-activity-status";
                status.textContent = isComplete ? "Completed" : "Start →";
                anchor.append(copy, status);
                list.appendChild(anchor);
            });
        } catch (error) {
            var list = document.getElementById("ws-home-activities");
            list.replaceChildren();
            var message = document.createElement("p");
            message.className = "ws-home-empty";
            message.textContent = "Your saved study plan could not be loaded. Open Student Passport to review your saved progress.";
            list.appendChild(message);
            console.error("Could not render the saved homepage progress:", error);
        }
    }

    if (!core) {
        document.getElementById("ws-home-activities").textContent = "Progress is unavailable because the learning system did not load.";
        return;
    }
    window.addEventListener("woodpecker-progress-updated", render);
    window.addEventListener("storage", function (event) {
        if (event.key === core.STORAGE_KEY) render();
    });
    render();
}());
