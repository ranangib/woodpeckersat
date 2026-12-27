(function () {
    var destinations = {
        practice: [
            { label: "Practice Questions", href: "/reading-practice.html" },
            { label: "Full-Length Practice Tests", href: "/practice-test.html" },
            { label: "SAT Score Calculator", href: "/sat-english-score-calculator.html" },
            { label: "SAT Speed Rush", href: "/speed-rush.html" }
        ],
        study: [
            { label: "Grammar Guide", href: "https://www.blog.woodpeckersat.online/grammar-guide" },
            { label: "SAT Strategy", href: "https://www.blog.woodpeckersat.online/how-to-consistently-score-well-on-the-english-sat-module" },
            { label: "Study Resources", href: "/best-sat-resources.html" },
            { label: "Study Planner", href: "/study-planner.html" },
            { label: "Student Passport", href: "/student-passport.html" },
            { label: "SAT Question Types", href: "https://www.blog.woodpeckersat.online/master-all-sat-english-question-types" },
            { label: "Grammar Study Plan", href: "/grammar-plan.html" },
            { label: "Grammar Videos", href: "/sat-grammar-videos.html" },
            { label: "Grammar Practice Test 1", href: "/sat-grammar-practice-test-1.html" },
            { label: "Grammar Practice Test 2", href: "/sat-grammar-practice-test-2.html" },
            { label: "Grammar Practice Test 3", href: "/sat-grammar-practice-test-3.html" }
        ],
        rewards: [
            { label: "Referral Rewards", href: "/rewards.html" },
            { label: "Volunteer Opportunities", href: "/volunteer-hours.html" }
        ],
        more: [
            { label: "About", href: "/about.html" },
            { label: "Contact", href: "/contact.html" },
            { label: "Privacy Policy", href: "/privacy.html" },
            { label: "SAT Question Types", href: "https://www.blog.woodpeckersat.online/master-all-sat-english-question-types" },
            { label: "SAT Score Regression Tool", href: "/learn-sat-regression.html" },
            { label: "Student Passport", href: "/student-passport.html" },
            { label: "Submit Questions", href: "/upload.html" },
            { label: "Question Studio", href: "/question-studio/" },
            { label: "Blog", href: "https://www.blog.woodpeckersat.online/" }
        ]
    };

    function link(item, className) {
        var anchor = document.createElement("a");
        anchor.href = item.href;
        anchor.textContent = item.label;
        if (className) anchor.className = className;
        return anchor;
    }

    function details(label, items, className) {
        var menu = document.createElement("details");
        menu.className = "site-menu" + (className ? " " + className : "");
        var summary = document.createElement("summary");
        summary.textContent = label;
        var panel = document.createElement("div");
        panel.className = "site-dropdown";
        items.forEach(function (item) { panel.appendChild(link(item)); });
        menu.appendChild(summary);
        menu.appendChild(panel);
        return menu;
    }

    function dashboardSection(path) {
        if (path === "/" || path === "/index.html") return "home";
        if (path === "/study-planner.html") {
            var view = new URLSearchParams(window.location.search).get("view");
            return view === "mistakes" ? "mistakes" : view === "dashboard" ? "performance" : view === "edit" ? "edit" : "plan";
        }
        return "page:" + path;
    }

    function isDashboardPage(path) {
        return [
            "/",
            "/index.html",
            "/study-planner.html",
            "/practice-test.html",
            "/reading-practice.html",
            "/student-passport.html",
            "/best-sat-resources.html"
        ].indexOf(path) !== -1;
    }

    function dashboardLink(item, section, activeSection) {
        var anchor = link(item, "ws-side-link" + (section === activeSection ? " is-active" : ""));
        var icon = document.createElement("span");
        icon.className = "ws-side-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = item.icon;
        var label = document.createElement("span");
        label.textContent = item.label;
        anchor.replaceChildren(icon, label);
        if (section === activeSection) anchor.setAttribute("aria-current", "page");
        return anchor;
    }

    function startDashboardSessionGate() {
        var core = window.WoodpeckerLearningCore;
        if (window.location.pathname.toLowerCase() === "/student-passport.html") return;

        var overlay = document.createElement("section");
        overlay.className = "ws-passport-gate";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-labelledby", "ws-gate-title");
        overlay.innerHTML =
            '<div class="ws-gate-card">' +
                '<p class="ws-gate-eyebrow">WOODPECKERSAT STUDENT ACCESS</p>' +
                '<h1 id="ws-gate-title">Open your Student Passport</h1>' +
                '<p class="ws-gate-copy">Import your passport JSON to open this study session. Your passport stays on this device unless you export and move it yourself.</p>' +
                '<button class="ws-gate-primary" type="button" data-ws-import>Import Student Passport</button>' +
                '<button class="ws-gate-secondary" type="button" data-ws-new>Start a new local passport</button>' +
                '<a class="ws-gate-link" href="/student-passport.html">Go to passport manager</a>' +
                '<p class="ws-gate-note">This is a local profile selector, not password-based identity verification. Anyone with access to this browser profile may use its saved data.</p>' +
                '<input type="file" accept=".json,application/json" hidden data-ws-file>' +
                '<p class="ws-gate-status" role="status" aria-live="polite"></p>' +
            '</div>';
        document.body.appendChild(overlay);

        var input = overlay.querySelector("[data-ws-file]");
        var status = overlay.querySelector(".ws-gate-status");
        if (!core) {
            status.textContent = "The progress system could not be loaded. Reload this page before continuing.";
            status.classList.add("is-error");
            overlay.querySelectorAll("button").forEach(function (button) { button.disabled = true; });
            return;
        }
        overlay.querySelector("[data-ws-import]").addEventListener("click", function () {
            input.value = "";
            input.click();
        });
        input.addEventListener("change", async function () {
            var file = input.files && input.files[0];
            if (!file) return;
            if (file.size > 10 * 1024 * 1024) {
                status.textContent = "This passport is larger than 10 MB.";
                return;
            }
            try {
                var passport = JSON.parse(await file.text());
                var validationError = core.validatePassport(passport);
                if (validationError) throw new Error(validationError);
                core.importPassport(passport, "replace");
                sessionStorage.setItem("woodpeckerPassportSession", passport.studentId);
                window.location.reload();
            } catch (error) {
                status.textContent = "Passport could not be opened: " + error.message;
                status.classList.add("is-error");
            }
        });
        overlay.querySelector("[data-ws-new]").addEventListener("click", function () {
            try {
                var snapshot = core.readSnapshot();
                var planner = snapshot.plannerState || {};
                var hasProgress = Boolean(
                    planner.onboarding ||
                    (planner.weeklyPlans || []).length ||
                    planner.currentAssignment ||
                    Object.keys(snapshot.readingPractice.answers || {}).length ||
                    (snapshot.readingPractice.bookmarks || []).length ||
                    snapshot.readingPractice.currentQuestionId ||
                    (planner.mistakes || []).length ||
                    (planner.bookmarkedQuestions || []).length ||
                    Object.keys(snapshot.practiceTests.results || {}).length ||
                    Object.keys(snapshot.practiceTests.progress && snapshot.practiceTests.progress.moduleAnswers || {}).length ||
                    Boolean(snapshot.practiceTests.progress && snapshot.practiceTests.progress.active)
                );
                if (hasProgress) {
                    status.textContent = "This browser already has progress. Export it in the passport manager before starting a separate profile.";
                    status.classList.add("is-error");
                    return;
                }
                snapshot.studentId = core.createStudentId();
                snapshot.profile = {};
                snapshot.plannerState = null;
                snapshot.readingPractice = {
                    version: 1,
                    answers: {},
                    currentQuestionId: "",
                    currentIndex: 0,
                    bookmarks: []
                };
                snapshot.practiceTests = { version: 1, progress: {}, results: {} };
                core.writeSnapshot(snapshot);
                sessionStorage.setItem("woodpeckerPassportSession", snapshot.studentId);
                window.location.reload();
            } catch (error) {
                status.textContent = "A new passport could not be created: " + error.message;
                status.classList.add("is-error");
            }
        });

        try {
            var snapshot = core.readSnapshot();
            if (sessionStorage.getItem("woodpeckerPassportSession") === snapshot.studentId) {
                overlay.remove();
            }
        } catch (error) {
            status.textContent = "Saved progress could not be opened: " + error.message;
            status.classList.add("is-error");
        }
    }

    function initializeDashboard(header, path) {
        var activeSection = dashboardSection(path);
        var brand = header.querySelector(".wordmark, .score-wordmark, .rush-brand, .blog-brand");
        if (!brand) {
            brand = link({ label: "WoodpeckerSAT", href: "/" }, "wordmark");
            brand.setAttribute("aria-label", "WoodpeckerSAT home");
        }

        header.classList.add("ws-app-header");
        header.replaceChildren();
        var toggle = document.createElement("button");
        toggle.className = "ws-mobile-menu";
        toggle.type = "button";
        toggle.setAttribute("aria-label", "Open learning navigation");
        toggle.setAttribute("aria-expanded", "false");
        toggle.innerHTML = "<span></span><span></span><span></span>";

        var context = document.createElement("div");
        context.className = "ws-header-context";
        context.innerHTML = '<span class="ws-header-kicker">SAT LEARNING</span><span class="ws-header-title">Your study space</span>';

        var passportLink = link({ label: "Student Passport", href: "/student-passport.html" }, "ws-header-passport");
        passportLink.setAttribute("aria-label", "Open Student Passport");
        header.append(toggle, brand, context, passportLink);

        var sidebar = document.createElement("aside");
        sidebar.className = "ws-sidebar";
        sidebar.setAttribute("aria-label", "Student dashboard");

        var sidebarBrand = link({ label: "WoodpeckerSAT", href: "/" }, "ws-sidebar-brand");
        sidebarBrand.innerHTML = 'Woodpecker<span>SAT</span>';
        sidebar.appendChild(sidebarBrand);
        var course = document.createElement("div");
        course.className = "ws-course-label";
        course.textContent = "★   SAT";
        sidebar.appendChild(course);

        var nav = document.createElement("nav");
        nav.setAttribute("aria-label", "Learning navigation");
        var navigationGroups = [
            {
                heading: "",
                items: [
                    { label: "Home", href: "/", icon: "⌂", section: "home" },
                    { label: "Study Plan", href: "/study-planner.html?view=calendar", icon: "▦", section: "plan" },
                    { label: "Change Plan", href: "/study-planner.html?view=edit", icon: "✎", section: "edit" },
                    { label: "Practice Tests", href: "/practice-test.html", icon: "▣", section: "page:/practice-test.html" },
                    { label: "Question Bank", href: "/reading-practice.html", icon: "⌕", section: "page:/reading-practice.html" },
                    { label: "Mistakes", href: "/study-planner.html?view=mistakes#sp-mistake-list", icon: "↗", section: "mistakes" },
                    { label: "Performance", href: "/study-planner.html?view=dashboard", icon: "⌁", section: "performance" }
                ]
            },
            {
                heading: "PRACTICE & TOOLS",
                items: [
                    { label: "SAT Score Calculator", href: "/sat-english-score-calculator.html", icon: "▤", section: "page:/sat-english-score-calculator.html" },
                    { label: "SAT Speed Rush", href: "/speed-rush.html", icon: "◷", section: "page:/speed-rush.html" },
                    { label: "Study Resources", href: "/best-sat-resources.html", icon: "▧", section: "page:/best-sat-resources.html" },
                    { label: "Student Passport", href: "/student-passport.html", icon: "◉", section: "page:/student-passport.html" },
                    { label: "Free Mentorship", href: "/free-mentorship.html", icon: "♡", section: "page:/free-mentorship.html" },
                    { label: "Referral Rewards", href: "/rewards.html", icon: "★", section: "page:/rewards.html" },
                    { label: "Volunteer Opportunities", href: "/volunteer-hours.html", icon: "✦", section: "page:/volunteer-hours.html" }
                ]
            },
            {
                heading: "STUDY GUIDES",
                items: [
                    { label: "Grammar Guide", href: "https://www.blog.woodpeckersat.online/grammar-guide", icon: "Aa", section: "" },
                    { label: "SAT Strategy", href: "https://www.blog.woodpeckersat.online/how-to-consistently-score-well-on-the-english-sat-module", icon: "↗", section: "" },
                    { label: "SAT Question Types", href: "https://www.blog.woodpeckersat.online/master-all-sat-english-question-types", icon: "?", section: "" },
                    { label: "Grammar Study Plan", href: "/grammar-plan.html", icon: "▦", section: "page:/grammar-plan.html" },
                    { label: "Grammar Videos", href: "/sat-grammar-videos.html", icon: "▷", section: "page:/sat-grammar-videos.html" },
                    { label: "Grammar Practice Test 1", href: "/sat-grammar-practice-test-1.html", icon: "1", section: "page:/sat-grammar-practice-test-1.html" },
                    { label: "Grammar Practice Test 2", href: "/sat-grammar-practice-test-2.html", icon: "2", section: "page:/sat-grammar-practice-test-2.html" },
                    { label: "Grammar Practice Test 3", href: "/sat-grammar-practice-test-3.html", icon: "3", section: "page:/sat-grammar-practice-test-3.html" }
                ]
            },
            {
                heading: "MORE",
                items: [
                    { label: "SAT Score Regression Tool", href: "/learn-sat-regression.html", icon: "⌁", section: "page:/learn-sat-regression.html" },
                    { label: "Submit Questions", href: "/upload.html", icon: "+", section: "page:/upload.html" },
                    { label: "Question Studio", href: "/question-studio/", icon: "▣", section: "page:/question-studio/" },
                    { label: "Blog", href: "https://www.blog.woodpeckersat.online/", icon: "▤", section: "" },
                    { label: "About", href: "/about.html", icon: "i", section: "page:/about.html" },
                    { label: "Contact", href: "/contact.html", icon: "✉", section: "page:/contact.html" },
                    { label: "Privacy Policy", href: "/privacy.html", icon: "◈", section: "page:/privacy.html" }
                ]
            }
        ];
        navigationGroups.forEach(function (group) {
            if (group.heading) {
                var heading = document.createElement("p");
                heading.className = "ws-sidebar-heading";
                heading.textContent = group.heading;
                nav.appendChild(heading);
            }
            group.items.forEach(function (item) {
                nav.appendChild(dashboardLink(item, item.section, activeSection));
            });
        });
        sidebar.appendChild(nav);

        var profile = link({ label: "Student Passport", href: "/student-passport.html" }, "ws-sidebar-profile");
        var avatar = document.createElement("span");
        avatar.className = "ws-profile-avatar";
        avatar.textContent = "S";
        var profileText = document.createElement("span");
        profileText.className = "ws-profile-label";
        profileText.textContent = "Student Passport";
        profile.replaceChildren(avatar, profileText);
        sidebar.appendChild(profile);

        var layout = document.createElement("div");
        layout.className = "ws-dashboard-layout";
        var workspace = document.createElement("div");
        workspace.className = "ws-dashboard-workspace";
        var backdrop = document.createElement("button");
        backdrop.className = "ws-sidebar-backdrop";
        backdrop.type = "button";
        backdrop.setAttribute("aria-label", "Close learning navigation");

        Array.prototype.slice.call(document.body.children).forEach(function (child) {
            if (child.tagName !== "SCRIPT") workspace.appendChild(child);
        });
        layout.append(sidebar, workspace, backdrop);
        document.body.appendChild(layout);
        document.body.classList.add("ws-student-dashboard");

        function closeMenu() {
            document.body.classList.remove("ws-menu-open");
            toggle.setAttribute("aria-expanded", "false");
        }
        toggle.addEventListener("click", function () {
            var open = document.body.classList.toggle("ws-menu-open");
            toggle.setAttribute("aria-expanded", String(open));
        });
        backdrop.addEventListener("click", closeMenu);
        sidebar.addEventListener("click", function (event) {
            if (event.target.closest("a")) closeMenu();
        });

        var style = document.createElement("link");
        style.rel = "stylesheet";
        style.href = "/student-dashboard.css?v=20261227-change-plan";
        document.head.appendChild(style);

        var snapshot = window.WoodpeckerLearningCore;
        if (path !== "/student-passport.html" && path !== "/best-sat-resources.html") {
            startDashboardSessionGate();
        }
        if (snapshot) {
            try {
                var local = snapshot.readSnapshot();
                profileText.textContent = local.profile && local.profile.name
                    ? local.profile.name
                    : "Student " + local.studentId.slice(0, 8);
                avatar.textContent = profileText.textContent.charAt(0).toUpperCase();
            } catch (error) {
                profileText.textContent = "Passport unavailable";
            }
        }
    }

    function initialize() {
        var header = document.querySelector("header.topbar, header.score-topbar, header.rush-header, header.blog-topbar");
        if (!header) return;

        var path = window.location.pathname.toLowerCase();
        if (isDashboardPage(path)) {
            initializeDashboard(header, path);
            return;
        }

        header.classList.add("site-header");
        var existingLinks = Array.prototype.slice.call(header.querySelectorAll("nav a"));
        var brand = header.querySelector(".wordmark, .score-wordmark, .rush-brand, .blog-brand");
        if (!brand) {
            brand = link({ label: "WoodpeckerSAT", href: "/" }, "wordmark");
            brand.setAttribute("aria-label", "WoodpeckerSAT home");
        }

        var nav = document.createElement("nav");
        nav.className = "site-nav";
        nav.id = "site-primary-nav";
        nav.setAttribute("aria-label", "Primary navigation");
        nav.appendChild(details("Practice", destinations.practice));
        nav.appendChild(details("Study Tools", destinations.study));
        nav.appendChild(link({ label: "Blog", href: "https://www.blog.woodpeckersat.online/" }, "site-nav-link"));
        nav.appendChild(link({ label: "Free Mentorship", href: "/free-mentorship.html" }, "site-nav-link"));
        nav.appendChild(details("Rewards", destinations.rewards));

        var button = document.createElement("button");
        button.className = "site-nav-toggle";
        button.type = "button";
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-controls", nav.id);
        button.setAttribute("aria-label", "Open navigation menu");
        button.innerHTML = '<span></span><span></span><span></span>';

        var cta = link({ label: "Start Practicing", href: "/reading-practice.html" }, "site-nav-cta");
        header.replaceChildren(brand, button, nav, cta);

        var footer = document.querySelector("footer");
        var footerNav = footer && footer.querySelector("nav");
        if (footer && !footerNav) {
            footerNav = document.createElement("nav");
            footerNav.className = "footer-links site-footer-links";
            footerNav.setAttribute("aria-label", "Footer navigation");
            footer.appendChild(footerNav);
        }

        if (footerNav) {
            var known = Object.create(null);
            Array.prototype.forEach.call(footerNav.querySelectorAll("a[href]"), function (anchor) {
                var url = new URL(anchor.href, window.location.href);
                known[(url.origin === window.location.origin ? "" : url.origin) + url.pathname + url.hash] = true;
            });
            existingLinks.forEach(function (anchor) {
                var url = new URL(anchor.href, window.location.href);
                var key = (url.origin === window.location.origin ? "" : url.origin) + url.pathname + url.hash;
                if (!known[key]) {
                    var copied = link({ label: anchor.textContent.trim(), href: url.origin === window.location.origin ? url.pathname + url.hash : url.href });
                    footerNav.appendChild(copied);
                    known[key] = true;
                }
            });
            destinations.more.forEach(function (item) {
                var url = new URL(item.href, window.location.origin);
                var key = (url.origin === window.location.origin ? "" : url.origin) + url.pathname + url.hash;
                if (!known[key]) {
                    footerNav.appendChild(link(item));
                    known[key] = true;
                }
            });
            [
                { label: "Practice Questions", href: "/reading-practice.html" },
                { label: "Full-Length Practice Tests", href: "/practice-test.html" },
                { label: "Grammar Guide", href: "https://www.blog.woodpeckersat.online/grammar-guide" },
                { label: "SAT Strategy", href: "https://www.blog.woodpeckersat.online/how-to-consistently-score-well-on-the-english-sat-module" },
                { label: "Study Resources", href: "/best-sat-resources.html" },
                { label: "Study Planner", href: "/study-planner.html" },
                { label: "Student Passport", href: "/student-passport.html" },
                { label: "SAT Question Types", href: "https://www.blog.woodpeckersat.online/master-all-sat-english-question-types" },
                { label: "Blog", href: "https://www.blog.woodpeckersat.online/" },
                { label: "Free Mentorship", href: "/free-mentorship.html" },
                { label: "Referral Rewards", href: "/rewards.html" },
                { label: "Volunteer Opportunities", href: "/volunteer-hours.html" }
            ].forEach(function (item) {
                var url = new URL(item.href, window.location.origin);
                var key = (url.origin === window.location.origin ? "" : url.origin) + url.pathname + url.hash;
                if (!known[key]) {
                    footerNav.appendChild(link(item));
                    known[key] = true;
                }
            });
        }

        document.querySelectorAll("nav.primary-nav").forEach(function (oldNav) {
            if (oldNav !== nav) oldNav.remove();
        });

        button.addEventListener("click", function () {
            var isOpen = button.getAttribute("aria-expanded") === "true";
            button.setAttribute("aria-expanded", String(!isOpen));
            button.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
            nav.classList.toggle("is-open", !isOpen);
        });

        nav.addEventListener("click", function (event) {
            if (event.target.closest("a")) {
                nav.classList.remove("is-open");
                button.setAttribute("aria-expanded", "false");
                button.setAttribute("aria-label", "Open navigation menu");
            }
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                nav.querySelectorAll("details[open]").forEach(function (menu) { menu.open = false; });
                nav.classList.remove("is-open");
                button.setAttribute("aria-expanded", "false");
                button.setAttribute("aria-label", "Open navigation menu");
            }
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize);
    } else {
        initialize();
    }
}());
