(function () {
    'use strict';

    var testLength = document.getElementById('test-length');
    var incorrectCount = document.getElementById('incorrect-count');
    var incorrectRange = document.getElementById('incorrect-range');
    var rangeMax = document.getElementById('range-max');
    var scoreOutput = document.getElementById('estimated-score');
    var correctOutput = document.getElementById('correct-count');
    var incorrectOutput = document.getElementById('incorrect-result');
    var accuracyOutput = document.getElementById('accuracy-value');
    var accuracyStat = document.getElementById('accuracy-stat');
    var accuracyBar = document.getElementById('accuracy-bar');
    var accuracyFill = document.getElementById('accuracy-fill');
    var estimateContext = document.getElementById('estimate-context');
    var scoringNote = document.getElementById('scoring-note');

    var RAW_TO_SCALED = {
        54: 800, 53: 790, 52: 780, 51: 770, 50: 760,
        49: 750, 48: 740, 47: 730, 46: 720, 45: 710,
        44: 700, 43: 690, 42: 680, 41: 670, 40: 660,
        39: 650, 38: 640, 37: 630, 36: 620, 35: 610,
        34: 600, 33: 590, 32: 580, 31: 570, 30: 560,
        29: 550, 28: 540, 27: 530, 26: 520, 25: 510,
        24: 500, 23: 490, 22: 480, 21: 470, 20: 460,
        19: 450, 18: 440, 17: 430, 16: 420, 15: 410,
        14: 400, 13: 395, 12: 390, 11: 385, 10: 380,
        9: 370, 8: 360, 7: 350, 6: 335, 5: 320,
        4: 305, 3: 290, 2: 270, 1: 250, 0: 200
    };

    var scorePoints = Object.keys(RAW_TO_SCALED).map(Number).sort(function (a, b) {
        return a - b;
    });

    function estimateScore(correct, total) {
        var equivalentCorrect = correct / total * 54;

        for (var i = 0; i < scorePoints.length - 1; i++) {
            var lower = scorePoints[i];
            var upper = scorePoints[i + 1];
            if (equivalentCorrect >= lower && equivalentCorrect <= upper) {
                var proportion = (equivalentCorrect - lower) / (upper - lower);
                return Math.round(RAW_TO_SCALED[lower] +
                    proportion * (RAW_TO_SCALED[upper] - RAW_TO_SCALED[lower]));
            }
        }

        return equivalentCorrect >= 54 ? 800 : 200;
    }

    function getLengthDescription(total) {
        if (total === 27) {
            estimateContext.textContent = 'One module is not a full section; this is a section-equivalent estimate.';
            scoringNote.textContent = 'For a 27-question module, the calculator projects your accuracy onto the approximate 54-question Reading and Writing score lookup. The actual full-section score also depends on your second module and adaptive routing.';
        } else if (total === 98) {
            estimateContext.textContent = 'Extended/custom test: estimated by comparing your accuracy with the 54-question scale.';
            scoringNote.textContent = 'A 98-question test is longer than the current Digital SAT Reading and Writing section. The estimate compares your overall accuracy with WoodpeckerSAT\'s approximate 54-question score lookup; it is not a College Board conversion.';
        } else {
            estimateContext.textContent = 'Estimated from the full 54-question section.';
            scoringNote.textContent = 'Your correct-answer percentage is compared with WoodpeckerSAT\'s approximate 54-question Reading and Writing score lookup. The result is a planning estimate, not an official score report.';
        }
    }

    function update(source, commitNumber) {
        var total = Number(testLength.value);
        var entered = incorrectCount.value.trim() === '' ? 0 : Number(incorrectCount.value);
        if (!Number.isFinite(entered)) {
            entered = 0;
        }

        var incorrect = Math.max(0, Math.min(total, Math.floor(entered)));
        var correct = total - incorrect;
        var accuracy = correct / total * 100;
        var displayedAccuracy = Math.round(accuracy) + '%';

        incorrectCount.max = String(total);
        incorrectRange.max = String(total);
        rangeMax.textContent = String(total);
        incorrectRange.value = String(incorrect);
        if (source !== 'number' || commitNumber || incorrectCount.value.trim() !== '') {
            incorrectCount.value = String(incorrect);
        }

        scoreOutput.textContent = String(estimateScore(correct, total));
        correctOutput.textContent = String(correct);
        incorrectOutput.textContent = String(incorrect);
        accuracyOutput.textContent = displayedAccuracy;
        accuracyStat.textContent = displayedAccuracy;
        accuracyFill.style.width = accuracy + '%';
        accuracyBar.setAttribute('aria-valuenow', String(Math.round(accuracy)));
        getLengthDescription(total);
    }

    testLength.addEventListener('change', function () {
        update('length', true);
    });

    incorrectRange.addEventListener('input', function () {
        incorrectCount.value = incorrectRange.value;
        update('range', true);
    });

    incorrectCount.addEventListener('input', function () {
        update('number', false);
    });

    incorrectCount.addEventListener('change', function () {
        update('number', true);
    });

    document.getElementById('reset-calculator').addEventListener('click', function () {
        testLength.value = '54';
        incorrectCount.value = '0';
        update('reset', true);
        incorrectCount.focus();
    });

    var menuToggle = document.querySelector('.score-nav-toggle');
    var sidebar = document.querySelector('.sidebar');
    var sidebarBackdrop = document.querySelector('.sidebar-backdrop');
    var sidebarLinks = sidebar.querySelectorAll('a');

    function setSidebarOpen(open, returnFocus) {
        var isMobile = window.matchMedia('(max-width: 900px)').matches;
        var shouldOpen = isMobile && open;
        sidebar.classList.toggle('open', shouldOpen);
        sidebar.setAttribute('aria-hidden', String(isMobile && !shouldOpen));
        sidebarBackdrop.hidden = !shouldOpen;
        menuToggle.setAttribute('aria-expanded', String(shouldOpen));
        menuToggle.setAttribute('aria-label', shouldOpen ? 'Close navigation' : 'Open navigation');
        sidebarLinks.forEach(function (link) {
            link.tabIndex = isMobile && !shouldOpen ? -1 : 0;
        });

        if (returnFocus && !shouldOpen) {
            menuToggle.focus();
        } else if (shouldOpen) {
            sidebarLinks[0].focus();
        }
    }

    setSidebarOpen(false, false);

    menuToggle.addEventListener('click', function () {
        setSidebarOpen(menuToggle.getAttribute('aria-expanded') !== 'true', false);
    });

    sidebarBackdrop.addEventListener('click', function () {
        setSidebarOpen(false, true);
    });

    sidebarLinks.forEach(function (link) {
        link.addEventListener('click', function () {
            setSidebarOpen(false, false);
        });
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
            setSidebarOpen(false, true);
        }
    });

    window.addEventListener('resize', function () {
        if (!window.matchMedia('(max-width: 900px)').matches) {
            setSidebarOpen(false, false);
        }
    });

    update('init', true);
})();
