"use strict";

// ==========================================
// 1. API AND HTML ELEMENTS
// ==========================================

const API_URL = "https://marcconrad.com/uob/banana/api.php?out=json";

const $ = id => document.getElementById(id);

const authScreen = $("authScreen");
const gameDashboard = $("gameDashboard");
const authForm = $("authForm");

const playerNameInput = $("playerName");
const playerPinInput = $("playerPin");
const confirmPinInput = $("confirmPin");
const confirmPinGroup = $("confirmPinGroup");

const authSubmitBtn = $("authSubmitBtn");
const authError = $("authError");
const authTitle = $("authTitle");
const authSubtitle = $("authSubtitle");

const tabLoginBtn = $("tabLoginBtn");
const tabRegisterBtn = $("tabRegisterBtn");
const authSwitchBtn = $("authSwitchBtn");
const authSwitchMessage = $("authSwitchMessage");

const togglePinBtn = $("togglePinBtn");
const closeAuthBtn = $("closeAuthBtn");
const logoutBtn = $("logoutBtn");

const timerBar = $("timerBar");
const timerLabel = $("timerLabel");
const scoreElement = $("score");
const timerElement = $("timer");
const attemptsElement = $("attempts");
const streakElement = $("streak");

const gameStatus = $("gameStatus");
const puzzleImage = $("puzzleImage");
const welcomeMessage = $("welcomeMessage");
const lobbyPlaceholder = $("lobbyPlaceholder");
const startGameBtn = $("startGameBtn");

const answerForm = $("answerForm");
const answerInput = $("answerInput");
const submitBtn = $("submitBtn");
const feedbackElement = $("feedback");

const newPuzzleBtn = $("newPuzzleBtn");
const hintBtn = $("hintBtn");
const hintBanner = $("hintBanner");
const resetBtn = $("resetBtn");

const achievementCount = $("achievementCount");

const matchSummaryModal = $("matchSummaryModal");
const modalFinalScore = $("modalFinalScore");
const modalCorrect = $("modalCorrect");
const modalWrong = $("modalWrong");
const modalAccuracy = $("modalAccuracy");
const modalRankMsg = $("modalRankMsg");
const playAgainBtn = $("playAgainBtn");

const navItems = document.querySelectorAll(".g-hub-nav-item");

const dashboardViews = [
    "arenaView",
    "statsView",
    "matchesView",
    "achievementsView",
    "settingsView"
];

const totalMatchesElement = $("totalMatches");
const totalCorrectElement = $("totalCorrect");
const overallAccuracyElement = $("overallAccuracy");
const bestScoreDisplay = $("bestScoreDisplay");
const bestStreakElement = $("bestStreak");
const totalPointsElement = $("totalPoints");
const performanceMessage = $("performanceMessage");

const matchHistoryList = $("matchHistoryList");
const achievementPageCount = $("achievementPageCount");

const settingsUsername = $("settingsUsername");
const soundToggle = $("soundToggle");
const difficultySelect = $("difficultySelect");
const durationSelect = $("durationSelect");
const saveSettingsBtn = $("saveSettingsBtn");
const settingsFeedback = $("settingsFeedback");


// ==========================================
// 2. GAME STATE
// ==========================================

let isRegisterMode = false;
let currentUsername = "";

let score = 0;
let attempts = 0;
let streak = 0;
let correctAnswers = 0;

let timeleft = 60;
let gameDuration = 60;

let bestScore = 0;
let bestStreakValue = 0;

let currentSolution = null;

let answerChecked = false;
let gameOver = false;
let gameStarted = false;

let timerId = null;
let answerTimeoutId = null;

let puzzleRequestId = 0;

const unlockedAchievements = new Set();

const DEFAULT_STATS = {
    totalMatches: 0,
    totalCorrect: 0,
    totalAttempts: 0,
    totalPoints: 0,
    bestStreak: 0
};

let playerStats = { ...DEFAULT_STATS };
let matchHistory = [];

let playerSettings = {
    sound: true,
    difficulty: "normal",
    duration: 60
};


// ==========================================
// 3. EVENT LISTENERS
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    tabLoginBtn.addEventListener("click", () => {
        setAuthMode(false);
    });

    tabRegisterBtn.addEventListener("click", () => {
        setAuthMode(true);
    });

    authSwitchBtn.addEventListener("click", () => {
        setAuthMode(!isRegisterMode);
    });

    togglePinBtn.addEventListener("click", () => {

        const hidden = playerPinInput.type === "password";

        playerPinInput.type = hidden ? "text" : "password";

        togglePinBtn.textContent = hidden ? "HIDE" : "SHOW";
    });

    closeAuthBtn.addEventListener("click", () => {
        authForm.reset();
        setAuthMode(false);
    });

    authForm.addEventListener("submit", handleAuthentication);

    logoutBtn.addEventListener("click", logout);

    startGameBtn.addEventListener("click", initChallenge);

    answerForm.addEventListener("submit", checkAnswer);

    newPuzzleBtn.addEventListener("click", () => {

        if (gameStarted && !gameOver) {
            loadNewPuzzle();
        }
    });

    hintBtn.addEventListener("click", toggleHint);

    resetBtn.addEventListener("click", resetGame);

    playAgainBtn.addEventListener("click", initChallenge);

    saveSettingsBtn.addEventListener("click", savePlayerSettings);

    // Sidebar navigation
    navItems.forEach(item => {

        item.addEventListener("click", event => {

            event.preventDefault();

            const targetView = item.dataset.view;

            showDashboardView(targetView);

            navItems.forEach(nav => {
                nav.classList.remove("active");
            });

            item.classList.add("active");
        });
    });

    // Initial interface
    setAuthMode(false);
});


// ==========================================
// 4. LOGIN AND REGISTRATION MODE
// ==========================================

function setAuthMode(register) {

    isRegisterMode = register;

    authError.hidden = true;
    authForm.reset();

    playerPinInput.type = "password";
    togglePinBtn.textContent = "SHOW";

    if (register) {

        tabRegisterBtn.classList.add("active");
        tabLoginBtn.classList.remove("active");

        authTitle.textContent = "Create Account";

        authSubtitle.textContent =
            "Join BananaQuest and start your adventure.";

        authSubmitBtn.textContent = "CREATE ACCOUNT →";

        confirmPinGroup.hidden = false;
        confirmPinInput.required = true;

        authSwitchMessage.textContent =
            "Already have an account?";

        authSwitchBtn.textContent = "Login here";

    } else {

        tabLoginBtn.classList.add("active");
        tabRegisterBtn.classList.remove("active");

        authTitle.textContent = "Welcome Back!";

        authSubtitle.textContent =
            "Login to continue your adventure.";

        authSubmitBtn.textContent = "LOGIN TO ARCADE →";

        confirmPinGroup.hidden = true;
        confirmPinInput.required = false;

        authSwitchMessage.textContent =
            "New to BananaQuest?";

        authSwitchBtn.textContent = "Create account";
    }
}


// ==========================================
// 5. ACCOUNT STORAGE
// ==========================================

function getAccounts() {

    try {

        return JSON.parse(
            localStorage.getItem("bananaAccounts") || "{}"
        );

    } catch (error) {

        console.error("Account storage error:", error);

        return {};
    }
}


function saveAccounts(accounts) {

    try {

        localStorage.setItem(
            "bananaAccounts",
            JSON.stringify(accounts)
        );

        return true;

    } catch (error) {

        console.error("Account saving error:", error);

        showError(
            "Unable to save account data in this browser."
        );

        return false;
    }
}


// ==========================================
// 6. LOGIN AND REGISTRATION
// ==========================================

function handleAuthentication(event) {

    event.preventDefault();

    const username = playerNameInput.value
        .trim()
        .toLowerCase();

    const pin = playerPinInput.value.trim();

    if (!/^[a-zA-Z0-9_]{3,16}$/.test(username)) {

        return showError(
            "Username must be 3–16 characters using letters, numbers or underscores."
        );
    }

    if (!/^\d{4,8}$/.test(pin)) {

        return showError(
            "PIN must contain 4–8 digits."
        );
    }

    const accounts = getAccounts();

    if (isRegisterMode) {

        const confirmPin = confirmPinInput.value.trim();

        if (pin !== confirmPin) {
            return showError("PINs do not match.");
        }

        if (accounts[username]) {
            return showError(
                "Username already exists. Please login."
            );
        }

        accounts[username] = {
            pin: pin,
            bestScore: 0,
            achievements: []
        };

        if (!saveAccounts(accounts)) return;

        enterGameDashboard(username, 0);

    } else {

        if (!accounts[username]) {

            return showError(
                "User not found. Please register first."
            );
        }

        if (accounts[username].pin !== pin) {

            return showError(
                "Incorrect PIN. Please try again."
            );
        }

        enterGameDashboard(
            username,
            accounts[username].bestScore || 0
        );
    }
}


function showError(message) {

    authError.textContent = message;
    authError.hidden = false;
}


// ==========================================
// 7. ENTER DASHBOARD
// ==========================================
function enterGameDashboard(username, userBestScore) {
    currentUsername = username;
    bestScore = Number(userBestScore) || 0;

    authScreen.hidden = true;
    gameDashboard.hidden = false;
    logoutBtn.hidden = false;

    welcomeMessage.textContent =
        `WELCOME, ${username.toUpperCase()}!`;

    // Load player data BEFORE achievements.
    loadPlayerData();
    loadPlayerSettings();

    // Recalculate achievements from actual player progress.
    loadPlayerAchievements();

    renderPlayerStats();
    renderPlayerSettings();

    showDashboardView("arenaView");

    navItems.forEach(item => {
        item.classList.toggle(
            "active",
            item.dataset.view === "arenaView"
        );
    });

    resetGame();
}


// ==========================================
// 8. SAVE PLAYER PROGRESS
// ==========================================

function savePlayerProgress() {
    if (!currentUsername) return;

    const accounts = getAccounts();
    const account = accounts[currentUsername];

    if (!account) return;

    account.bestScore = Math.max(
        Number(account.bestScore) || 0,
        bestScore
    );

    account.achievements =
        Array.from(unlockedAchievements);

    saveAccounts(accounts);
}


// ==========================================
// 9. ACHIEVEMENT SYSTEM
// ==========================================

function loadPlayerAchievements() {
    unlockedAchievements.clear();

    // First Banana
    if (playerStats.totalCorrect >= 1) {
        unlockedAchievements.add("ach-1");
    }

    // Streak Master
    if (playerStats.bestStreak >= 3) {
        unlockedAchievements.add("ach-2");
    }

    // High Scorer
    if (bestScore >= 50) {
        unlockedAchievements.add("ach-3");
    }

    // Brain Master
    if (playerStats.totalCorrect >= 10) {
        unlockedAchievements.add("ach-4");
    }

    renderAchievements();
}


function renderAchievements() {

    const ids = [
        "ach-1",
        "ach-2",
        "ach-3",
        "ach-4"
    ];

    ids.forEach(id => {

        const card = $(id);

        const pageCard = $(`page-${id}`);

        const unlocked = unlockedAchievements.has(id);

        if (card) {
            card.classList.toggle("unlocked", unlocked);
            card.classList.toggle("locked", !unlocked);
        }

        if (pageCard) {
            pageCard.classList.toggle("unlocked", unlocked);
            pageCard.classList.toggle("locked", !unlocked);
        }
    });

    achievementCount.textContent =
        `${unlockedAchievements.size}/4`;

    if (achievementPageCount) {

        achievementPageCount.textContent =
            `${unlockedAchievements.size}/4 UNLOCKED`;
    }
}


function checkAchievements() {

    if (correctAnswers >= 1) {
        unlock("ach-1");
    }

    if (streak >= 3) {
        unlock("ach-2");
    }

    if (score >= 50) {
        unlock("ach-3");
    }

    if (correctAnswers >= 10) {
        unlock("ach-4");
    }
}


function unlock(id) {

    if (unlockedAchievements.has(id)) return;

    unlockedAchievements.add(id);

    renderAchievements();

    savePlayerProgress();
}


// ==========================================
// 10. START CHALLENGE
// ==========================================

function initChallenge() {

    resetGame();

    gameStarted = true;
    gameOver = false;

    lobbyPlaceholder.hidden = true;

    matchSummaryModal.hidden = true;

    newPuzzleBtn.disabled = false;
    hintBtn.disabled = false;

    startTimer();

    loadNewPuzzle();
}


// ==========================================
// 11. LOGOUT
// ==========================================

function logout() {

    clearInterval(timerId);
    clearTimeout(answerTimeoutId);

    timerId = null;
    answerTimeoutId = null;

    puzzleRequestId++;

    gameStarted = false;
    gameOver = false;

    currentSolution = null;

    authScreen.hidden = false;
    gameDashboard.hidden = true;

    logoutBtn.hidden = true;

    currentUsername = "";

    authForm.reset();

    setAuthMode(false);
}


// ==========================================
// 12. DASHBOARD NAVIGATION
// ==========================================

function showDashboardView(viewId) {

    dashboardViews.forEach(id => {

        const section = $(id);

        if (section) {
            section.hidden = id !== viewId;
        }
    });

    const selectedView = $(viewId);

    if (!selectedView) return;

    if (viewId === "statsView") {
        renderPlayerStats();
    }

    if (viewId === "matchesView") {
        renderMatchHistory();
    }

    if (viewId === "achievementsView") {
        renderAchievementPage();
    }

    if (viewId === "settingsView") {
        renderPlayerSettings();
    }
}


// ==========================================
// 13. LOAD BANANA PUZZLE API
// ==========================================

async function loadNewPuzzle() {

    if (gameOver || !gameStarted) return;

    clearTimeout(answerTimeoutId);

    answerTimeoutId = null;

    const requestId = ++puzzleRequestId;

    currentSolution = null;

    answerChecked = false;

    answerInput.value = "";

    answerInput.disabled = true;

    submitBtn.disabled = true;

    puzzleImage.hidden = true;

    puzzleImage.onload = null;

    puzzleImage.onerror = null;

    hintBanner.hidden = true;

    newPuzzleBtn.disabled = true;

    gameStatus.textContent = "FETCHING...";

    feedbackElement.textContent =
        "Loading your next puzzle...";

    feedbackElement.className = "feedback";

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("API request failed.");
        }

        const data = await response.json();

        if (
            !data ||
            typeof data.question !== "string" ||
            !data.question.trim() ||
            !Number.isInteger(Number(data.solution))
        ) {

            throw new Error("Invalid puzzle data received.");
        }

        if (
            requestId !== puzzleRequestId ||
            gameOver ||
            !gameStarted
        ) return;

        currentSolution = Number(data.solution);

        puzzleImage.onload = () => {

            if (
                requestId !== puzzleRequestId ||
                gameOver ||
                !gameStarted
            ) return;

            puzzleImage.hidden = false;

            answerInput.disabled = false;

            submitBtn.disabled = false;

            newPuzzleBtn.disabled = false;

            answerInput.focus();

            gameStatus.textContent = "ARENA ACTIVE";

            feedbackElement.textContent =
                "Solve the missing digit puzzle!";
        };

        puzzleImage.onerror = () => {

            if (
                requestId !== puzzleRequestId ||
                gameOver
            ) return;

            currentSolution = null;

            gameStatus.textContent = "IMAGE ERROR";

            feedbackElement.textContent =
                "Puzzle image could not load. Try another puzzle.";

            feedbackElement.className = "feedback error";

            newPuzzleBtn.disabled = false;
        };

        puzzleImage.src = data.question;

    } catch (error) {

        if (
            requestId !== puzzleRequestId ||
            gameOver
        ) return;

        console.error("Puzzle loading error:", error);

        currentSolution = null;

        gameStatus.textContent = "CONNECTION ERROR";

        feedbackElement.textContent =
            "Unable to load puzzle. Check your internet and try again.";

        feedbackElement.className = "feedback error";

        newPuzzleBtn.disabled = false;
    }
}


// ==========================================
// 14. HINT SYSTEM
// ==========================================

function toggleHint() {

    if (
        !hintBanner ||
        gameOver ||
        !gameStarted
    ) return;

    hintBanner.hidden = !hintBanner.hidden;
}


// ==========================================
// 15. GAME TIMER
// ==========================================

function startTimer() {

    if (timerId !== null) return;

    timerId = setInterval(() => {

        if (gameOver || !gameStarted) return;

        timeleft--;

        if (timeleft <= 0) {

            timeleft = 0;

            updateTimerDisplay();

            endGame("TIME EXPIRED");

        } else {

            updateTimerDisplay();
        }

    }, 1000);
}


// ==========================================
// 16. UPDATE TIMER
// ==========================================

function updateTimerDisplay() {

    const displayTime = Math.max(0, timeleft);

    timerElement.textContent = displayTime;

    timerLabel.textContent =
        `${displayTime} SECONDS`;

    const percentage =
        gameDuration > 0
            ? (displayTime / gameDuration) * 100
            : 0;

    timerBar.style.width = `${percentage}%`;
}


// ==========================================
// 17. CHECK ANSWER
// ==========================================

function checkAnswer(event) {

    event.preventDefault();

    if (
        gameOver ||
        !gameStarted ||
        answerChecked ||
        currentSolution === null
    ) return;

    const value = answerInput.value.trim();

    if (!/^\d+$/.test(value)) {

        feedbackElement.textContent =
            "Please enter a valid whole number.";

        feedbackElement.className =
            "feedback error";

        return;
    }

    attempts++;

    attemptsElement.textContent = attempts;

    answerChecked = true;

    answerInput.disabled = true;

    submitBtn.disabled = true;

    newPuzzleBtn.disabled = true;

    if (Number(value) === currentSolution) {

        correctAnswers++;

        streak++;

        bestStreakValue = Math.max(
            bestStreakValue,
            streak
        );

        score += 10;

        scoreElement.textContent = score;

        streakElement.textContent = streak;

        feedbackElement.textContent =
            "✓ CORRECT! +10 PTS!";

        feedbackElement.className =
            "feedback success";

        checkAchievements();

    } else {

        streak = 0;

        streakElement.textContent = "0";

        feedbackElement.textContent =
            `❌ INCORRECT! ANSWER WAS ${currentSolution}`;

        feedbackElement.className =
            "feedback error";
    }

    answerTimeoutId = setTimeout(() => {

        answerTimeoutId = null;

        if (!gameOver && gameStarted) {
            loadNewPuzzle();
        }

    }, 1200);
}


// ==========================================
// 18. PLAYER DATA STORAGE
// ==========================================

function loadPlayerData() {

    const statsKey = `bananaStats_${currentUsername}`;

    const historyKey = `bananaHistory_${currentUsername}`;

    try {

        playerStats = {
            ...DEFAULT_STATS,
            ...JSON.parse(
                localStorage.getItem(statsKey) || "{}"
            )
        };

        matchHistory = JSON.parse(
            localStorage.getItem(historyKey) || "[]"
        );

        if (!Array.isArray(matchHistory)) {
            matchHistory = [];
        }

    } catch (error) {

        console.error("Player data loading error:", error);

        playerStats = { ...DEFAULT_STATS };

        matchHistory = [];
    }
}


function savePlayerData() {

    if (!currentUsername) return;

    try {

        localStorage.setItem(
            `bananaStats_${currentUsername}`,
            JSON.stringify(playerStats)
        );

        localStorage.setItem(
            `bananaHistory_${currentUsername}`,
            JSON.stringify(matchHistory)
        );

    } catch (error) {

        console.error("Player data saving error:", error);
    }
}


// ==========================================
// 19. RECORD COMPLETED MATCH
// ==========================================

function recordCompletedMatch() {

    const accuracy = attempts > 0
        ? Math.round(
            (correctAnswers / attempts) * 100
        )
        : 0;

    playerStats.totalMatches++;

    playerStats.totalCorrect += correctAnswers;

    playerStats.totalAttempts += attempts;

    playerStats.totalPoints += score;

    playerStats.bestStreak = Math.max(
        playerStats.bestStreak,
        bestStreakValue
    );

    const match = {

        number: playerStats.totalMatches,

        score: score,

        correct: correctAnswers,

        wrong: attempts - correctAnswers,

        accuracy: accuracy,

        date: new Date().toLocaleString()
    };

    matchHistory.unshift(match);

    matchHistory = matchHistory.slice(0, 20);

    savePlayerData();
}


// ==========================================
// 20. PLAYER STATISTICS
// ==========================================

function renderPlayerStats() {

    if (!totalMatchesElement) return;

    const accuracy = playerStats.totalAttempts > 0
        ? Math.round(
            (playerStats.totalCorrect /
            playerStats.totalAttempts) * 100
        )
        : 0;

    totalMatchesElement.textContent =
        playerStats.totalMatches;

    totalCorrectElement.textContent =
        playerStats.totalCorrect;

    overallAccuracyElement.textContent =
        `${accuracy}%`;

    bestScoreDisplay.textContent = bestScore;

    bestStreakElement.textContent =
        playerStats.bestStreak;

    totalPointsElement.textContent =
        playerStats.totalPoints;

    if (playerStats.totalMatches === 0) {

        performanceMessage.textContent =
            "Complete your first match to discover your performance.";

    } else if (accuracy >= 80) {

        performanceMessage.textContent =
            "Excellent performance! Your puzzle-solving accuracy is outstanding.";

    } else if (accuracy >= 50) {

        performanceMessage.textContent =
            "Good progress! Keep practising to improve your accuracy.";

    } else {

        performanceMessage.textContent =
            "Keep training! Every completed challenge helps you improve.";
    }
}


// ==========================================
// 21. MATCH HISTORY
// ==========================================

function renderMatchHistory() {

    if (!matchHistoryList) return;

    if (matchHistory.length === 0) {

        matchHistoryList.innerHTML = `
            <div class="empty-state">
                <span>🎮</span>
                <h3>No matches recorded yet</h3>
                <p>Finish your first challenge to see your match history here.</p>
            </div>
        `;

        return;
    }

    matchHistoryList.innerHTML =
        matchHistory.map(match => `

            <article class="match-history-card">

                <div>
                    <h3>⚔️ MATCH #${Number(match.number)}</h3>
                    <p>${escapeHTML(match.date)}</p>
                </div>

                <div class="match-result">
                    <strong>${Number(match.score)} PTS</strong>
                    <span>${Number(match.accuracy)}% accuracy</span>
                </div>

                <div class="match-details">
                    <span>✅ ${Number(match.correct)} correct</span>
                    <span>❌ ${Number(match.wrong)} wrong</span>
                </div>

            </article>

        `).join("");
}


// ==========================================
// 22. ACHIEVEMENT PAGE
// ==========================================

function renderAchievementPage() {

    renderAchievements();
}


// ==========================================
// 23. SETTINGS
// ==========================================

function renderPlayerSettings() {

    settingsUsername.textContent =
        currentUsername.toUpperCase();

    soundToggle.checked =
        playerSettings.sound;

    difficultySelect.value =
        playerSettings.difficulty;

    durationSelect.value =
        String(playerSettings.duration);
}


function savePlayerSettings() {

    if (!currentUsername) return;

    playerSettings.sound = soundToggle.checked;

    playerSettings.difficulty =
        difficultySelect.value;

    playerSettings.duration =
        Number(durationSelect.value);

    try {

        localStorage.setItem(
            `bananaSettings_${currentUsername}`,
            JSON.stringify(playerSettings)
        );

        gameDuration = playerSettings.duration;

        // Apply the new duration immediately when not playing.
        if (!gameStarted) {

            timeleft = gameDuration;

            updateTimerDisplay();
        }

        settingsFeedback.textContent =
            "✓ Your settings have been saved successfully!";

        settingsFeedback.className =
            "feedback success";

    } catch (error) {

        console.error("Settings saving error:", error);

        settingsFeedback.textContent =
            "Unable to save settings.";

        settingsFeedback.className =
            "feedback error";
    }
}


function loadPlayerSettings() {

    try {

        const savedSettings = localStorage.getItem(
            `bananaSettings_${currentUsername}`
        );

        if (savedSettings) {

            const parsed = JSON.parse(savedSettings);

            playerSettings = {
                ...playerSettings,
                ...parsed
            };
        }

    } catch (error) {

        console.error("Settings loading error:", error);
    }

    // Validate stored settings.
    if (![30, 60, 90].includes(Number(playerSettings.duration))) {
        playerSettings.duration = 60;
    }

    if (!["easy", "normal", "hard"].includes(playerSettings.difficulty)) {
        playerSettings.difficulty = "normal";
    }

    playerSettings.duration = Number(playerSettings.duration);

    gameDuration = playerSettings.duration;
}


// ==========================================
// 24. END GAME
// ==========================================

function endGame(message) {

    if (gameOver) return;

    clearInterval(timerId);

    clearTimeout(answerTimeoutId);

    timerId = null;

    answerTimeoutId = null;

    puzzleRequestId++;

    gameOver = true;

    gameStarted = false;

    currentSolution = null;

    answerInput.disabled = true;

    submitBtn.disabled = true;

    newPuzzleBtn.disabled = true;

    hintBtn.disabled = true;

    gameStatus.textContent = message;

    if (score > bestScore) {
        bestScore = score;
    }

    // Save completed match.
    recordCompletedMatch();

    savePlayerProgress();

    renderPlayerStats();

    renderMatchHistory();

    const wrong = attempts - correctAnswers;

    const accuracy = attempts > 0
        ? Math.round(
            (correctAnswers / attempts) * 100
        )
        : 0;

    modalFinalScore.textContent = score;

    modalCorrect.textContent = correctAnswers;

    modalWrong.textContent = wrong;

    modalAccuracy.textContent = `${accuracy}%`;

    modalRankMsg.textContent =
        accuracy >= 80
            ? "🌟 OUTSTANDING SPEED RUN!"
            : accuracy >= 50
                ? "👏 GREAT EFFORT! SOLID RUN."
                : "💪 KEEP TRAINING TO IMPROVE!";

    matchSummaryModal.hidden = false;
}


// ==========================================
// 25. RESET GAME
// ==========================================

function resetGame() {

    clearInterval(timerId);

    clearTimeout(answerTimeoutId);

    timerId = null;

    answerTimeoutId = null;

    // Cancel old API requests.
    puzzleRequestId++;

    score = 0;

    attempts = 0;

    streak = 0;

    correctAnswers = 0;

    timeleft = gameDuration;

    bestStreakValue = 0;

    currentSolution = null;

    answerChecked = false;

    gameOver = false;

    gameStarted = false;

    // Reset HUD.
    scoreElement.textContent = "0";

    attemptsElement.textContent = "0";

    streakElement.textContent = "0";

    updateTimerDisplay();

    // Disable gameplay until a new challenge starts.
    answerInput.disabled = true;

    submitBtn.disabled = true;

    newPuzzleBtn.disabled = true;

    hintBtn.disabled = true;

    answerInput.value = "";

    hintBanner.hidden = true;

    matchSummaryModal.hidden = true;

    puzzleImage.hidden = true;

    puzzleImage.onload = null;

    puzzleImage.onerror = null;

    lobbyPlaceholder.hidden = false;

    gameStatus.textContent = "LOBBY READY";

    feedbackElement.textContent =
        'Click "START CHALLENGE" to begin.';

    feedbackElement.className = "feedback";

    renderAchievements();
}


// ==========================================
// 26. HTML OUTPUT SAFETY
// ==========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}