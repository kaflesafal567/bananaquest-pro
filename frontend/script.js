"use strict";

// BananaQuest Pro — Frontend (talks to PHP backend)
const API = {
  auth:     "/bananaquest-pro/backend/api/auth.php",
  game:     "/bananaquest-pro/backend/api/game.php",
  stats:    "/bananaquest-pro/backend/api/stats.php",
  settings: "/bananaquest-pro/backend/api/settings.php",
};

const $ = (id) => document.getElementById(id);

// ---------- State ----------
let currentUser    = null;
let currentPuzzle  = null;     // { question, token }
let matchState     = { score: 0, correct: 0, wrong: 0, streak: 0 };
let playerSettings = { sound: true, difficulty: "normal", duration: 60 };

let timerId  = null;
let timeLeft = 60;
let gameOver = false;


// SOUND ENGINE (Web Audio API — zero external file failures)

let audioCtx = null;

function playSound(type) {
  if (!playerSettings.sound) return;

  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;

    if (type === "start") {
      [392.0, 523.25].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.25, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.25);
      });
    } else if (type === "click") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(620, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === "correct") {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.07);
        gain.gain.setValueAtTime(0.28, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.26);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.26);
      });
    } else if (type === "wrong") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.linearRampToValueAtTime(105, now + 0.3);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (type === "achievement") {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.1);
        gain.gain.setValueAtTime(0.28, now + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.35);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.1);
        osc.stop(now + i * 0.1 + 0.35);
      });
    }
  } catch (e) {
    console.warn("Audio skipped:", e);
  }
}

// ---------- Helpers ----------
function setArenaControlsEnabled(enabled) {
  $("answerInput").disabled = !enabled;
  $("submitBtn").disabled   = !enabled;
  if ($("newPuzzleBtn")) $("newPuzzleBtn").disabled = !enabled;
  if ($("hintBtn"))      $("hintBtn").disabled      = !enabled;
}

async function api(path, { method = "GET", body = null } = {}) {
  const opts = {
    method,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
  };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(path, opts);
  let data;
  try {
    data = await res.json();
  } catch {
    data = { success: false, message: "Invalid server response." };
  }

  if (!res.ok || !data.success) {
    throw new Error(data.message || `HTTP ${res.status}`);
  }
  return data.data;
}


// 1. AUTH

let isRegisterMode = false;

function setAuthMode(register) {
  isRegisterMode = register;
  $("authError").hidden = true;
  $("authForm").reset();

  if (register) {
    $("tabRegisterBtn").classList.add("active");
    $("tabLoginBtn").classList.remove("active");
    $("authTitle").textContent = "Create Account";
    $("authSubtitle").textContent = "Join BananaQuest and start your adventure.";
    $("authSubmitBtn").textContent = "CREATE ACCOUNT →";
    $("confirmPinGroup").hidden = false;
    $("confirmPin").required = true;
  } else {
    $("tabLoginBtn").classList.add("active");
    $("tabRegisterBtn").classList.remove("active");
    $("authTitle").textContent = "Welcome Back!";
    $("authSubtitle").textContent = "Login to continue your adventure.";
    $("authSubmitBtn").textContent = "LOGIN TO ARCADE →";
    $("confirmPinGroup").hidden = true;
    $("confirmPin").required = false;
  }
}

async function handleAuth(event) {
  event.preventDefault();
  const username = $("playerName").value.trim().toLowerCase();
  const password = $("playerPin").value.trim();

  if (isRegisterMode && password !== $("confirmPin").value.trim()) {
    return showAuthError("Passwords do not match.");
  }

  try {
    const action = isRegisterMode ? "register" : "login";
    const { user } = await api(`${API.auth}?action=${action}`, {
      method: "POST",
      body: { username, password },
    });
    enterDashboard(user);
  } catch (err) {
    showAuthError(err.message);
  }
}

function showAuthError(msg) {
  $("authError").textContent = msg;
  $("authError").hidden = false;
}

async function logout() {
  try {
    await api(`${API.auth}?action=logout`, { method: "POST" });
  } catch {
    /* ignore */
  }
  clearInterval(timerId);
  currentUser = null;
  $("gameDashboard").hidden = true;
  $("authScreen").hidden = false;
  $("logoutBtn").hidden = true;
  setAuthMode(false);
}


// 2. ENTER DASHBOARD

async function enterDashboard(user) {
  currentUser = user;
  $("authScreen").hidden = true;
  $("gameDashboard").hidden = false;
  $("logoutBtn").hidden = false;
  $("welcomeMessage").textContent = `WELCOME, ${user.username.toUpperCase()}!`;

  await loadSettings();
  await loadAchievements();
  await renderStats();
  showDashboardView("arenaView");
  resetGame();
}

// 3. GAME
async function startChallenge() {
  resetGame();
  gameOver = false;
  $("lobbyPlaceholder").hidden = true;
  $("matchSummaryModal").hidden = true;

  playSound("start");

  timeLeft = playerSettings.duration;
  updateTimer();
  startTimer();
  await loadNewPuzzle(true);
}

async function loadNewPuzzle(isFresh = false) {
  if (gameOver) return;

  $("gameStatus").textContent = "FETCHING...";
  $("feedback").textContent = "Loading puzzle…";
  $("feedback").className = "feedback";
  $("answerInput").value = "";
  if ($("hintBanner")) $("hintBanner").hidden = true;
  setArenaControlsEnabled(false);

  try {
    const url = isFresh ? `${API.game}?action=puzzle&fresh=1` : `${API.game}?action=puzzle`;
    const data = await api(url);
    currentPuzzle = data; // { question, token }

    const img = $("puzzleImage");
    img.onload = () => {
      if (gameOver) return;
      img.hidden = false;
      setArenaControlsEnabled(true);
      $("answerInput").focus();
      $("gameStatus").textContent = "ARENA ACTIVE";
      $("feedback").textContent = "Find the value of the banana!";
    };

    img.onerror = () => {
      if (gameOver) return;
      $("gameStatus").textContent = "IMAGE ERROR";
      $("feedback").textContent = "Puzzle failed to load. Click NEXT to retry.";
      $("feedback").className = "feedback error";
      if ($("newPuzzleBtn")) $("newPuzzleBtn").disabled = false;
    };

    img.src = data.question;
  } catch (err) {
    $("gameStatus").textContent = "ERROR";
    $("feedback").textContent = err.message;
    $("feedback").className = "feedback error";
    if ($("newPuzzleBtn")) $("newPuzzleBtn").disabled = false;
  }
}

async function submitAnswer(event) {
  event.preventDefault();
  if (gameOver || !currentPuzzle) return;

  const value = $("answerInput").value.trim();
  if (!/^\d+$/.test(value)) {
    $("feedback").textContent = "Enter a valid whole number.";
    $("feedback").className = "feedback error";
    $("answerInput").focus();
    return;
  }

  setArenaControlsEnabled(false);

  try {
    const data = await api(`${API.game}?action=answer`, {
      method: "POST",
      body: { token: currentPuzzle.token, answer: Number(value) },
    });

    matchState = data.match;
    updateHUD();

    if (data.correct) {
      playSound("correct");
      $("feedback").textContent = "✓ CORRECT! +10 PTS!";
      $("feedback").className = "feedback success";
    } else {
      playSound("wrong");
      $("feedback").textContent = `❌ INCORRECT! ANSWER WAS ${data.solution}`;
      $("feedback").className = "feedback error";
    }

    setTimeout(() => {
      if (!gameOver) loadNewPuzzle(false);
    }, 1000);
  } catch (err) {
    $("feedback").textContent = err.message;
    $("feedback").className = "feedback error";
    setArenaControlsEnabled(true);
  }
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (gameOver) return;
    timeLeft--;
    updateTimer();
    if (timeLeft <= 0) endGame();
  }, 1000);
}

function updateTimer() {
  const safeTime = Math.max(0, timeLeft);
  $("timer").textContent = safeTime;
  $("timerLabel").textContent = `${safeTime} SECONDS`;
  const pct = (safeTime / playerSettings.duration) * 100;
  $("timerBar").style.width = `${pct}%`;
}

function updateHUD() {
  $("score").textContent    = matchState.score;
  $("attempts").textContent = matchState.correct + matchState.wrong;
  $("streak").textContent   = matchState.streak;
}

function getRankMessage(correct, accuracy) {
  if (correct === 0) return "💪 KEEP TRAINING! TRY SOLVING AT LEAST ONE!";
  if (correct < 3)   return "👍 GOOD START! SOLVE MORE FOR A HIGHER RANK!";
  if (accuracy >= 85 && correct >= 5) return "🌟 OUTSTANDING! TRUE BANANA MASTER!";
  if (accuracy >= 60) return "👏 GREAT EFFORT! SOLID ACCURACY!";
  return "🔥 NICE TRY! AIM FOR HIGHER ACCURACY!";
}

async function endGame() {
  if (gameOver) return;
  gameOver = true;
  clearInterval(timerId);
  setArenaControlsEnabled(false);
  $("gameStatus").textContent = "TIME UP";

  try {
    const result = await api(`${API.game}?action=finish`, { method: "POST" });

    $("modalFinalScore").textContent = result.finalScore;
    $("modalCorrect").textContent    = result.correct;
    $("modalWrong").textContent      = result.wrong;
    $("modalAccuracy").textContent   = `${result.accuracy}%`;
    $("modalRankMsg").textContent    = getRankMessage(result.correct, result.accuracy);

    $("matchSummaryModal").hidden = false;

    if (result.newAchievements && result.newAchievements.length > 0) {
      result.newAchievements.forEach((id) => showAchievementToast(id));
      playSound("achievement");
    }

    await renderStats();
    await loadAchievements();
  } catch (err) {
    console.error("Error ending game:", err);
    $("feedback").textContent = "Could not save match. Check connection.";
    $("feedback").className = "feedback error";
  }
}

function resetGame() {
  clearInterval(timerId);
  gameOver = false;
  currentPuzzle = null;
  matchState = { score: 0, correct: 0, wrong: 0, streak: 0 };
  timeLeft = playerSettings.duration;
  updateTimer();
  updateHUD();

  $("answerInput").value = "";
  setArenaControlsEnabled(false);
  if ($("hintBanner")) $("hintBanner").hidden = true;
  $("puzzleImage").hidden = true;
  $("lobbyPlaceholder").hidden = false;
  $("matchSummaryModal").hidden = true;
  $("feedback").textContent = 'Click "START CHALLENGE" to begin.';
  $("feedback").className = "feedback";
  $("gameStatus").textContent = "LOBBY READY";
}


// 4. STATS / ACHIEVEMENTS / SETTINGS

async function renderStats() {
  try {
    const { stats } = await api(`${API.stats}?action=summary`);
    $("totalMatches").textContent     = stats.total_matches;
    $("totalCorrect").textContent     = stats.total_correct;
    $("overallAccuracy").textContent  = `${stats.accuracy}%`;
    $("bestScoreDisplay").textContent = stats.best_score;
    $("bestStreak").textContent       = stats.best_streak;
    $("totalPoints").textContent      = stats.total_points;

    $("performanceMessage").textContent =
      stats.total_matches === 0
        ? "Complete your first match to discover your performance."
        : stats.accuracy >= 80
          ? "Excellent performance! Outstanding accuracy."
          : stats.accuracy >= 50
            ? "Good progress! Keep practising."
            : "Keep training! Every match helps.";

    const { matches } = await api(`${API.stats}?action=history`);
    $("matchHistoryList").innerHTML = matches.length === 0
      ? `<div class="empty-state"><span>🎮</span><h3>No matches yet</h3></div>`
      : matches.map((m, i) => `
        <article class="match-history-card">
          <div>
            <h3>⚔️ MATCH #${matches.length - i}</h3>
            <p>${new Date(m.played_at).toLocaleString()}</p>
          </div>
          <div class="match-result">
            <strong>${m.score} PTS</strong>
            <span>${m.accuracy}% accuracy</span>
          </div>
          <div class="match-details">
            <span>✅ ${m.correct_count} correct</span>
            <span>❌ ${m.wrong_count} wrong</span>
          </div>
        </article>`).join("");
  } catch (err) {
    console.error(err);
  }
}

async function loadAchievements() {
  try {
    const { achievements } = await api(`${API.stats}?action=achievements`);
    let unlocked = 0;
    achievements.forEach((a) => {
      const cards = [$(`ach-${a.id.split("-")[1]}`), $(`page-${a.id}`)].filter(Boolean);
      cards.forEach((c) => {
        c.classList.toggle("unlocked", !!a.unlocked);
        c.classList.toggle("locked",   !a.unlocked);
      });
      if (a.unlocked) unlocked++;
    });
    $("achievementCount").textContent = `${unlocked}/4`;
    $("achievementPageCount").textContent = `${unlocked}/4 UNLOCKED`;
  } catch (err) {
    console.error(err);
  }
}

function markAchievementUnlocked(id) {
  $(`ach-${id.split("-")[1]}`)?.classList.replace("locked", "unlocked");
  $(`page-${id}`)?.classList.replace("locked", "unlocked");
}

async function loadSettings() {
  try {
    const { settings } = await api(API.settings);
    playerSettings = {
      sound:      !!settings.sound_enabled,
      difficulty: settings.difficulty,
      duration:   Number(settings.duration_sec),
    };
    $("soundToggle").checked = playerSettings.sound;
    $("difficultySelect").value = playerSettings.difficulty;
    $("durationSelect").value = String(playerSettings.duration);

    if (currentUser) {
      $("settingsUsernameDisplay").textContent = currentUser.username.toUpperCase();
      $("avatarInitial").textContent = currentUser.username.charAt(0).toUpperCase();
    }
  } catch (err) {
    console.error(err);
  }
}

async function saveSettings() {
  try {
    await api(API.settings, {
      method: "POST",
      body: {
        sound: $("soundToggle").checked,
        difficulty: $("difficultySelect").value,
        duration: Number($("durationSelect").value),
      },
    });
    await loadSettings();
    playSound("start");
    $("settingsFeedback").textContent = "✓ Settings saved!";
    $("settingsFeedback").className = "feedback success";
  } catch (err) {
    $("settingsFeedback").textContent = err.message;
    $("settingsFeedback").className = "feedback error";
  }
}


// 5. NAVIGATION

const VIEWS = ["arenaView", "statsView", "matchesView", "achievementsView", "settingsView"];

function showDashboardView(id) {
  VIEWS.forEach((v) => { $(v).hidden = v !== id; });

  const hud = $("hudColumn");
  if (hud) {
    hud.hidden = (id !== "arenaView");
  }

  document.querySelectorAll(".g-hub-nav-item").forEach((n) => {
    n.classList.toggle("active", n.dataset.view === id);
  });

  if (id === "statsView")        renderStats();
  if (id === "achievementsView") loadAchievements();
  if (id === "settingsView")     loadSettings();
}

// ============================================================
// 6. WIRE UP
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  $("tabLoginBtn").addEventListener("click", () => setAuthMode(false));
  $("tabRegisterBtn").addEventListener("click", () => setAuthMode(true));
  $("authForm").addEventListener("submit", handleAuth);
  $("logoutBtn").addEventListener("click", logout);
  $("startGameBtn").addEventListener("click", startChallenge);
  $("answerForm").addEventListener("submit", submitAnswer);
  $("playAgainBtn").addEventListener("click", startChallenge);
  $("resetBtn").addEventListener("click", () => {
    playSound("click");
    resetGame();
  });
  $("saveSettingsBtn").addEventListener("click", saveSettings);

  if ($("closeModalBtn")) {
    $("closeModalBtn").addEventListener("click", () => {
      playSound("click");
      resetGame();
    });
  }

  if ($("newPuzzleBtn")) {
    $("newPuzzleBtn").addEventListener("click", () => {
      if (!gameOver) {
        playSound("click");
        loadNewPuzzle(false);
      }
    });
  }

  if ($("hintBtn")) {
    $("hintBtn").addEventListener("click", () => {
      if ($("hintBanner")) {
        playSound("click");
        $("hintBanner").hidden = !$("hintBanner").hidden;
      }
    });
  }

  // Live preview sound when toggling Sound Effects in Settings
  if ($("soundToggle")) {
    $("soundToggle").addEventListener("change", () => {
      playerSettings.sound = $("soundToggle").checked;
      if (playerSettings.sound) playSound("start");
    });
  }

  document.querySelectorAll(".g-hub-nav-item").forEach((item) => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      showDashboardView(item.dataset.view);
    });
  });

  api(`${API.auth}?action=me`)
    .then(({ user }) => enterDashboard(user))
    .catch(() => setAuthMode(false));
});

function showAchievementToast(id) {
  const toast = document.createElement("div");
  toast.className = "achievement-toast";
  toast.innerHTML = `
    <div class="toast-icon">🏆</div>
    <div class="toast-text">
      <strong>ACHIEVEMENT UNLOCKED!</strong>
      <span>You earned a new trophy.</span>
    </div>
  `;

  document.body.appendChild(toast);

  setTimeout(() => toast.classList.add("show"), 100);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}