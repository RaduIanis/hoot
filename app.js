import { newState, completeSession, stageFor, moodFor, MOOD_LINE } from "./logic.js";
import { SPRITES, drawSprite } from "./sprites.js";

const STORE_KEY = "hoot.v1";
const RING_LEN = 2 * Math.PI * 112; // matches r=112 in the svg

const $ = (id) => document.getElementById(id);
const els = {
  canvas: $("owl"),
  time: $("timeText"),
  stage: document.querySelector(".stage"),
  ring: $("ringFill"),
  mood: $("moodLine"),
  go: $("goBtn"),
  quit: $("quitBtn"),
  presets: [...document.querySelectorAll(".preset")],
  streakPill: $("streakPill"),
  streakNum: $("streakNum"),
  stageName: $("stageName"),
  xpNext: $("xpNext"),
  xpBar: $("xpBar"),
  xpFill: $("xpFill"),
  statMinutes: $("statMinutes"),
  statSessions: $("statSessions"),
  statBest: $("statBest"),
  reset: $("resetBtn"),
  toast: $("toast"),
};

// ---------- state ----------
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return newState();
    const parsed = JSON.parse(raw);
    return { ...newState(), ...parsed };
  } catch {
    return newState();
  }
}
function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    /* private mode: the app still works for this visit */
  }
}

let state = load();
let chosen = 25;
let phase = "idle"; // idle | running | paused
let endAt = 0;
let remaining = chosen * 60 * 1000;
let tickHandle = 0;
let toastTimer = 0;

// ---------- owl drawing ----------
const ctx = els.canvas.getContext("2d");
let blinkAt = performance.now() + 2400;
let hopUntil = 0;

function currentSprite() {
  const idx = stageFor(state.xp).index;
  if (idx === 0) return { rows: SPRITES.egg, scale: 12, hat: false };
  if (idx === 1) return { rows: SPRITES.chick, scale: 12, hat: false };
  if (idx === 2) return { rows: SPRITES.owl, scale: 11, hat: false };
  if (idx === 3) return { rows: SPRITES.owl, scale: 13, hat: false };
  return { rows: SPRITES.owl, scale: 14, hat: true };
}

function drawOwl(now) {
  const { rows, scale, hat } = currentSprite();
  const size = 16 * scale;
  const baseX = (256 - size) / 2;
  const baseY = (256 - size) / 2 + 6;

  let dy = Math.sin(now / 520) * 3;
  if (phase === "running") dy += Math.sin(now / 260) * 2;
  if (now < hopUntil) {
    const t = (hopUntil - now) / 900; // 1 to 0
    dy -= Math.sin(t * Math.PI) * 26;
  }

  const blinking = now >= blinkAt && now < blinkAt + 140;
  if (now >= blinkAt + 140) {
    blinkAt = now + 2200 + Math.random() * 2600;
  }

  ctx.clearRect(0, 0, 256, 256);
  drawSprite(ctx, rows, Math.round(baseX), Math.round(baseY + dy), scale, { blink: blinking });
  if (hat) drawSprite(ctx, SPRITES.hat, Math.round(baseX), Math.round(baseY + dy), scale, {});
}

function frame(now) {
  drawOwl(now);
  requestAnimationFrame(frame);
}

// ---------- rendering ----------
function fmt(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function paint() {
  const st = stageFor(state.xp);
  els.stageName.textContent = st.name;
  els.xpNext.textContent = st.next ? `${st.toNext} xp to ${st.next}` : "Top of the tree";
  els.xpFill.style.width = `${Math.round(st.progress * 100)}%`;
  els.xpBar.setAttribute("aria-valuenow", String(Math.round(st.progress * 100)));

  els.statMinutes.textContent = `${state.minutes} min`;
  els.statSessions.textContent = String(state.sessions);
  els.statBest.textContent = String(state.best || 0);

  els.streakNum.textContent = String(state.streak);
  els.streakPill.classList.toggle("is-hot", state.streak >= 3);

  els.mood.textContent = MOOD_LINE[moodFor(state, new Date())];

  if (phase === "idle") {
    els.time.textContent = fmt(chosen * 60 * 1000);
    els.go.textContent = "Start focus";
    els.go.classList.remove("is-running");
    els.quit.hidden = true;
    els.stage.classList.remove("is-running");
    setRing(0);
    for (const p of els.presets) p.disabled = false;
  } else if (phase === "running") {
    els.go.textContent = "Pause";
    els.go.classList.add("is-running");
    els.quit.hidden = false;
    els.stage.classList.add("is-running");
    for (const p of els.presets) p.disabled = true;
  } else {
    els.go.textContent = "Resume";
    els.go.classList.remove("is-running");
    els.quit.hidden = false;
    els.stage.classList.remove("is-running");
    for (const p of els.presets) p.disabled = true;
  }
  for (const p of els.presets) {
    const on = Number(p.dataset.min) === chosen;
    p.classList.toggle("is-on", on);
    p.setAttribute("aria-pressed", String(on));
  }
}

function setRing(fraction) {
  els.ring.style.strokeDasharray = String(RING_LEN);
  els.ring.style.strokeDashoffset = String(RING_LEN * (1 - fraction));
}

function showToast(text) {
  els.toast.textContent = text;
  els.toast.hidden = false;
  requestAnimationFrame(() => els.toast.classList.add("show"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove("show");
    setTimeout(() => (els.toast.hidden = true), 260);
  }, 3600);
}

// ---------- timer ----------
function tick() {
  if (phase !== "running") return;
  const left = endAt - Date.now();
  remaining = Math.max(0, left);
  els.time.textContent = fmt(remaining);
  const total = chosen * 60 * 1000;
  setRing(1 - remaining / total);
  if (left <= 0) finish();
}

function start() {
  endAt = Date.now() + remaining;
  phase = "running";
  clearInterval(tickHandle);
  tickHandle = setInterval(tick, 200);
  tick();
  paint();
}

function pause() {
  phase = "paused";
  remaining = Math.max(0, endAt - Date.now());
  clearInterval(tickHandle);
  paint();
}

function quit() {
  phase = "idle";
  remaining = chosen * 60 * 1000;
  clearInterval(tickHandle);
  paint();
  showToast("Session dropped. The timer is ready when you are.");
}

function finish() {
  clearInterval(tickHandle);
  phase = "idle";
  remaining = chosen * 60 * 1000;
  const done = chosen;
  const { state: next, event } = completeSession(state, done, new Date());
  state = next;
  save();
  hopUntil = performance.now() + 900;
  chime();
  paint();
  if (event.evolvedTo) {
    showToast(`+${done} xp · ${event.evolvedFrom} grew into ${event.evolvedTo}!`);
  } else if (event.streakUp) {
    showToast(`+${done} xp · ${event.streakUp} day streak`);
  } else {
    showToast(`+${done} xp · session fed`);
  }
}

// ---------- sound ----------
let audioCtx = null;
function chime() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audioCtx.currentTime;
    const notes = [
      [523.25, 0],
      [659.25, 0.12],
      [783.99, 0.24],
    ];
    for (const [freq, at] of notes) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t0 + at);
      gain.gain.exponentialRampToValueAtTime(0.2, t0 + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.35);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t0 + at);
      osc.stop(t0 + at + 0.4);
    }
  } catch {
    /* no audio available: the toast still tells the story */
  }
}

// ---------- wiring ----------
els.go.addEventListener("click", () => {
  if (phase === "idle" || phase === "paused") start();
  else pause();
});

els.quit.addEventListener("click", quit);

for (const p of els.presets) {
  p.addEventListener("click", () => {
    if (phase !== "idle") return;
    chosen = Number(p.dataset.min);
    remaining = chosen * 60 * 1000;
    paint();
  });
}

els.reset.addEventListener("click", () => {
  if (!confirm("Start over? The owl and every stat go back to zero.")) return;
  clearInterval(tickHandle);
  phase = "idle";
  chosen = 25;
  remaining = chosen * 60 * 1000;
  state = newState();
  save();
  paint();
  showToast("A fresh egg. Same owl, new start.");
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && phase === "running") tick();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

paint();
requestAnimationFrame(frame);
