// --- Constants ---
const WORK_MINUTES = 25;
const BREAK_MINUTES = 5;
const WORK_SECONDS = WORK_MINUTES * 60;
const BREAK_SECONDS = BREAK_MINUTES * 60;
const RING_CIRCUMFERENCE = 2 * Math.PI * 90; // r=90

// --- DOM refs ---
const modeLabel = document.getElementById('mode-label');
const timeDisplay = document.getElementById('time-display');
const ringProgress = document.getElementById('ring-progress');
const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnReset = document.getElementById('btn-reset');

// --- State ---
const State = { IDLE: 'idle', RUNNING: 'running', PAUSED: 'paused' };
let mode = 'work';          // 'work' | 'break'
let state = State.IDLE;
let totalSeconds = WORK_SECONDS;
let remainingSeconds = WORK_SECONDS;
let timerInterval = null;

// --- Audio ---
let audioCtx = null;

function playBeep() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sine';

    // Three-tone chime
    const now = audioCtx.currentTime;
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1100, now + 0.15);
    osc.frequency.setValueAtTime(1320, now + 0.3);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);

    osc.start(now);
    osc.stop(now + 0.6);
  } catch (_) {}
}

// --- Helpers ---
function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function updateDisplay() {
  timeDisplay.textContent = formatTime(remainingSeconds);

  const total = totalSeconds;
  const progress = remainingSeconds / total;
  const offset = RING_CIRCUMFERENCE * (1 - progress);
  ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;
  ringProgress.style.strokeDashoffset = offset;

  // Tray tooltip
  if (window.pomodoroAPI) {
    const label = mode === 'work' ? '专注' : '休息';
    window.pomodoroAPI.updateTrayTitle(`番茄钟 - ${label} ${formatTime(remainingSeconds)}`);
  }
}

function setMode(newMode) {
  mode = newMode;
  if (mode === 'work') {
    totalSeconds = WORK_SECONDS;
    modeLabel.textContent = '专注';
    modeLabel.classList.remove('break-mode');
    timeDisplay.classList.remove('break-time');
    ringProgress.classList.remove('break-ring');
  } else {
    totalSeconds = BREAK_SECONDS;
    modeLabel.textContent = '休息';
    modeLabel.classList.add('break-mode');
    timeDisplay.classList.add('break-time');
    ringProgress.classList.add('break-ring');
  }
  remainingSeconds = totalSeconds;
}

function updateButtons() {
  if (state === State.RUNNING) {
    btnStart.disabled = true;
    btnPause.disabled = false;
  } else if (state === State.PAUSED) {
    btnStart.disabled = false;
    btnPause.disabled = true;
  } else {
    btnStart.disabled = false;
    btnPause.disabled = true;
  }
}

function startTimer() {
  if (state === State.RUNNING) return;

  state = State.RUNNING;
  updateButtons();

  timerInterval = setInterval(() => {
    remainingSeconds--;
    updateDisplay();

    if (remainingSeconds <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      timerComplete();
    }
  }, 1000);
}

function pauseTimer() {
  state = State.PAUSED;
  updateButtons();
  clearInterval(timerInterval);
  timerInterval = null;
}

function resetTimer() {
  state = State.IDLE;
  clearInterval(timerInterval);
  timerInterval = null;
  setMode('work');
  updateButtons();
  updateDisplay();
}

async function timerComplete() {
  playBeep();
  if (window.pomodoroAPI) {
    await window.pomodoroAPI.onTimerComplete(mode);
  }

  // Switch mode
  const nextMode = mode === 'work' ? 'break' : 'work';
  setMode(nextMode);
  state = State.IDLE;
  updateButtons();
  updateDisplay();
}

// --- Init ---
ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;
ringProgress.style.strokeDashoffset = '0';
updateDisplay();
updateButtons();

btnStart.addEventListener('click', startTimer);
btnPause.addEventListener('click', pauseTimer);
btnReset.addEventListener('click', resetTimer);
