(function () {
    var destinations = {
        practice: [
            { label: "Practice Questions", href: "/reading-practice.html" },
            { label: "Full-Length Practice Tests", href: "/practice-test.html" },
            { label: "Daily SAT Question", href: "/#daily-question" },
            { label: "SAT Score Calculator", href: "/sat-english-score-calculator.html" },
            { label: "SAT Speed Rush", href: "/speed-rush.html" }
        ],
        study: [
            { label: "Grammar Guide", href: "https://www.blog.woodpeckersat.online/grammar-guide" },
            { label: "SAT Strategy", href: "https://www.blog.woodpeckersat.online/how-to-consistently-score-well-on-the-english-sat-module" },
            { label: "Study Resources", href: "/best-sat-resources.html" },
            { label: "Study Planner", href: "/study-planner.html" },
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

    function initialize() {
        var header = document.querySelector("header.topbar, header.score-topbar, header.rush-header, header.blog-topbar");
        if (!header) return;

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
                { label: "Daily SAT Question", href: "/#daily-question" },
                { label: "Grammar Guide", href: "https://www.blog.woodpeckersat.online/grammar-guide" },
                { label: "SAT Strategy", href: "https://www.blog.woodpeckersat.online/how-to-consistently-score-well-on-the-english-sat-module" },
                { label: "Study Resources", href: "/best-sat-resources.html" },
                { label: "Study Planner", href: "/study-planner.html" },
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
