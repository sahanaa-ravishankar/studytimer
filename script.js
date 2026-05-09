// ── Badge definitions ──────────────────────────────────────────────
const BADGES = [
  { id: 'flower', emoji: '🌸', label: 'Bloomer',   req: '1 day',  days: 1 },
  { id: 'bow',    emoji: '🎀', label: 'Dedicated', req: '3 days', days: 3 },
  { id: 'star',   emoji: '⭐', label: 'Superstar', req: '5 days', days: 5 },
  { id: 'heart',  emoji: '💖', label: 'Devoted',   req: '7 days', days: 7 },
];

// ── Motivation messages ────────────────────────────────────────────
const MOTIVATIONS = {
  idle:  [
    'ready to bloom? 🌸 press start!',
    "let's do this, bestie 💗",
    'your future self says thank you ✨',
  ],
  study: [
    'focus mode activated ✨',
    "you're doing amazing 💗",
    'one minute at a time 🌷',
    'soft girl studying era 🎀',
    'bloom where you are planted 🌸',
  ],
  break: [
    'rest is productive too 🌸',
    'you earned this break 💖',
    'recharge your sparkle ✨',
    'sip some water, bestie 🌷',
  ],
  done: [
    "session complete! you're glowing ✨",
    'look at you, so dedicated 💗',
    'streak growing! keep going 🔥',
  ],
};

// ── App state ──────────────────────────────────────────────────────
let state = {
  mode:           'study',
  running:        false,
  paused:         false,
  totalSeconds:   25 * 60,
  remaining:      25 * 60,
  interval:       null,
  motivationTimer: null,

  // Persisted via localStorage
  streak:         parseInt(localStorage.getItem('streak')        || '0'),
  sessionsToday:  parseInt(localStorage.getItem('sessionsToday') || '0'),
  totalSessions:  parseInt(localStorage.getItem('totalSessions') || '0'),
  lastStudyDate:  localStorage.getItem('lastStudyDate')          || '',
};

// ── Persistence helpers ────────────────────────────────────────────
function save() {
  localStorage.setItem('streak',        state.streak);
  localStorage.setItem('sessionsToday', state.sessionsToday);
  localStorage.setItem('totalSessions', state.totalSessions);
  localStorage.setItem('lastStudyDate', state.lastStudyDate);
}

/**
 * Called on page load and before any session completion.
 * Resets sessionsToday if the calendar date has changed.
 * Resets the streak if the user missed a day.
 */
function checkStreak() {
  const today     = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86_400_000).toDateString();

  if (state.lastStudyDate !== today) {
    // Missed more than one day → reset streak
    if (state.lastStudyDate !== yesterday && state.lastStudyDate !== '') {
      state.streak = 0;
    }
    state.sessionsToday = 0;
    state.lastStudyDate = today;
    localStorage.setItem('lastStudyDate',  today);
    localStorage.setItem('sessionsToday', '0');
  }
}

// ── Display helpers ────────────────────────────────────────────────
function formatTime(totalSec) {
  const m   = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return (m   < 10 ? '0' : '') + m   + ':'
       + (sec < 10 ? '0' : '') + sec;
}

function updateDisplay() {
  // Timer digits
  document.getElementById('timerDisplay').innerHTML =
    formatTime(state.remaining) + '<span class="blink-cursor">|</span>';

  // Progress bar
  const pct = (state.remaining / state.totalSeconds) * 100;
  document.getElementById('progressFill').style.width = pct + '%';

  // Streak & sessions
  document.getElementById('streakCount').textContent   = state.streak;
  document.getElementById('sessionsToday').textContent = state.sessionsToday + ' sessions today';
  document.getElementById('totalSessions').textContent = state.totalSessions + ' total';

  renderBadges();
}

function renderBadges() {
  const grid = document.getElementById('badgesGrid');
  grid.innerHTML = '';

  BADGES.forEach(b => {
    const unlocked = state.streak >= b.days;

    const div = document.createElement('div');
    div.className = 'badge-item ' + (unlocked ? 'unlocked' : 'locked');
    div.innerHTML = `
      <div class="badge-icon">${b.emoji}</div>
      <div class="badge-label">${b.label}</div>
      <div class="badge-req">${b.req}</div>
    `;
    grid.appendChild(div);
  });
}

// ── Motivation cycling ─────────────────────────────────────────────
function setMotivation(category) {
  clearInterval(state.motivationTimer);

  const list = MOTIVATIONS[category] || MOTIVATIONS.idle;
  let idx = Math.floor(Math.random() * list.length);
  const el = document.getElementById('motivationText');

  function show() {
    el.style.animation = 'none';
    // Force reflow so the animation restarts cleanly
    void el.offsetHeight;
    el.style.animation = 'fadeIn 0.5s ease';
    el.textContent = list[idx];
  }

  show();

  state.motivationTimer = setInterval(() => {
    idx = (idx + 1) % list.length;
    show();
  }, 8000);
}

// ── Mode switching ─────────────────────────────────────────────────
function switchMode(mode) {
  if (state.running || state.paused) handleReset();

  state.mode         = mode;
  state.totalSeconds = mode === 'study' ? 25 * 60 : 5 * 60;
  state.remaining    = state.totalSeconds;

  document.getElementById('studyTab').classList.toggle('active', mode === 'study');
  document.getElementById('breakTab').classList.toggle('active', mode === 'break');
  document.getElementById('sessionLabel').textContent =
    mode === 'study' ? 'study session' : 'break time ☕';

  setMotivation('idle');
  updateDisplay();
}

// ── Timer controls ─────────────────────────────────────────────────
function handleStart() {
  // Resume from pause or start fresh
  state.paused  = false;
  state.running = true;

  const startBtn = document.getElementById('startBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  startBtn.style.display = 'none';
  pauseBtn.style.display = '';

  setMotivation(state.mode === 'study' ? 'study' : 'break');

  state.interval = setInterval(tick, 1000);
}

function handlePause() {
  clearInterval(state.interval);
  state.running = false;
  state.paused  = true;

  const startBtn = document.getElementById('startBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  startBtn.style.display = '';
  startBtn.innerHTML     = '▶ Resume';
  pauseBtn.style.display = 'none';

  setMotivation('idle');
}

function handleReset() {
  clearInterval(state.interval);
  clearInterval(state.motivationTimer);

  state.running  = false;
  state.paused   = false;
  state.remaining = state.totalSeconds;

  const startBtn = document.getElementById('startBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  startBtn.style.display = '';
  startBtn.innerHTML     = '▶ Start';
  pauseBtn.style.display = 'none';

  setMotivation('idle');
  updateDisplay();
}

// ── Tick ───────────────────────────────────────────────────────────
function tick() {
  if (state.remaining <= 0) {
    clearInterval(state.interval);
    onSessionComplete();
    return;
  }
  state.remaining--;
  updateDisplay();
}

// ── Session completion ─────────────────────────────────────────────
function onSessionComplete() {
  state.running = false;

  const startBtn = document.getElementById('startBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  startBtn.style.display = '';
  startBtn.innerHTML     = '▶ Start';
  pauseBtn.style.display = 'none';

  if (state.mode === 'study') {
    // Update streak — only increment once per calendar day
    checkStreak();
    if (state.sessionsToday === 0) {
      state.streak++;
      state.lastStudyDate = new Date().toDateString();
    }
    state.sessionsToday++;
    state.totalSessions++;
    save();
    updateDisplay();

    showConfetti();
    showPopup('💗', 'session complete!', 'good job!! take a break 💗');
    setMotivation('done');
    setTimeout(() => switchMode('break'), 400);
  } else {
    showPopup('🌸', 'break is over!', 'back to study mode! you got this ✨');
    setMotivation('done');
    setTimeout(() => switchMode('study'), 400);
  }
}

// ── Popup ──────────────────────────────────────────────────────────
function showPopup(emoji, title, msg) {
  document.getElementById('popupEmoji').textContent = emoji;
  document.getElementById('popupTitle').textContent = title;
  document.getElementById('popupMsg').textContent   = msg;
  document.getElementById('popupOverlay').classList.add('show');
}

function closePopup() {
  document.getElementById('popupOverlay').classList.remove('show');
}

// ── Confetti burst ─────────────────────────────────────────────────
function showConfetti() {
  const container = document.getElementById('confettiContainer');
  const pieces    = ['🌸', '💖', '⭐', '🌷', '✨', '🎀', '💗', '🌺'];

  for (let i = 0; i < 32; i++) {
    setTimeout(() => {
      const el       = document.createElement('div');
      el.className   = 'confetti-piece';
      el.textContent = pieces[Math.floor(Math.random() * pieces.length)];
      el.style.left      = Math.random() * 100 + '%';
      el.style.fontSize  = (14 + Math.random() * 16) + 'px';
      const dur          = 2.5 + Math.random() * 2;
      el.style.animation = `confettiFall ${dur}s linear forwards`;
      container.appendChild(el);
      setTimeout(() => el.remove(), dur * 1000);
    }, i * 80);
  }
}

// ── Floating background emojis ─────────────────────────────────────
function initFloatingEmojis() {
  const bg     = document.getElementById('floatingBg');
  const emojis = ['🌸', '💖', '⭐', '🌷', '✨', '🎀', '💗'];

  for (let i = 0; i < 16; i++) {
    const el       = document.createElement('div');
    el.className   = 'float-emoji';
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.left      = Math.random() * 100 + '%';
    el.style.fontSize  = (12 + Math.random() * 14) + 'px';
    const dur          = 12 + Math.random() * 18;
    const delay        = Math.random() * 15;
    el.style.animation = `floatUp ${dur}s ${delay}s linear infinite`;
    bg.appendChild(el);
  }
}

// ── Dark Mode ──────────────────────────────────────────────────────

/**
 * Toggles dark mode on <body> and persists the preference.
 * Called by the ☀️/🌙 button in the title bar.
 */
function toggleDark() {
  const isDark = document.body.classList.toggle('dark');
  localStorage.setItem('darkMode', isDark ? '1' : '0');
  document.getElementById('darkToggle').textContent = isDark ? '🌙' : '☀️';
}

/** Restore the user's saved theme on page load. */
function initDarkMode() {
  const saved = localStorage.getItem('darkMode');
  if (saved === '1') {
    document.body.classList.add('dark');
    document.getElementById('darkToggle').textContent = '🌙';
  } else {
    document.getElementById('darkToggle').textContent = '☀️';
  }
}

// ── Init ───────────────────────────────────────────────────────────
initDarkMode();
checkStreak();
updateDisplay();
setMotivation('idle');
initFloatingEmojis();