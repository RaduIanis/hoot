// Pure game logic for Hoot. No DOM, no timers: safe to import in node tests.

export const STAGES = [
  { at: 0, name: "Egg", blurb: "Something is warming up in there." },
  { at: 25, name: "Hatchling", blurb: "A tiny fluff with big eyes." },
  { at: 80, name: "Owlet", blurb: "Ear tufts. Opinions." },
  { at: 200, name: "Owl", blurb: "Wide awake, keeps count." },
  { at: 450, name: "Sage Owl", blurb: "Knows where the answers live." },
];

export const PRESETS = [15, 25, 45];

export function newState() {
  return { xp: 0, minutes: 0, sessions: 0, streak: 0, best: 0, lastDay: null };
}

// Local calendar day as YYYY-MM-DD, so a session at 00:10 counts for that day.
export function dayKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysBetween(fromKey, toKey) {
  const a = Date.parse(fromKey + "T00:00:00Z");
  const b = Date.parse(toKey + "T00:00:00Z");
  return Math.round((b - a) / 86400000);
}

export function stageFor(xp) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i++) {
    if (xp >= STAGES[i].at) index = i;
  }
  const current = STAGES[index];
  const next = STAGES[index + 1] || null;
  const span = next ? next.at - current.at : 1;
  const done = next ? xp - current.at : 1;
  return {
    index,
    name: current.name,
    blurb: current.blurb,
    next: next ? next.name : null,
    toNext: next ? next.at - xp : 0,
    progress: next ? Math.min(1, Math.max(0, done / span)) : 1,
  };
}

// A finished focus session. Returns { state, event } without mutating the input.
export function completeSession(state, minutes, date) {
  if (!(minutes > 0)) throw new Error("minutes must be positive");
  const day = dayKey(date);
  const before = stageFor(state.xp);

  let streak = state.streak;
  let streakUp = false;
  if (state.lastDay === day) {
    // already studied today
  } else if (state.lastDay && daysBetween(state.lastDay, day) === 1) {
    streak = state.streak + 1;
    streakUp = true;
  } else {
    streak = 1;
    streakUp = true;
  }

  const next = {
    ...state,
    xp: state.xp + minutes,
    minutes: state.minutes + minutes,
    sessions: state.sessions + 1,
    streak,
    best: Math.max(state.best || 0, streak),
    lastDay: day,
  };
  const after = stageFor(next.xp);

  return {
    state: next,
    event: {
      xpGain: minutes,
      evolvedFrom: after.index > before.index ? before.name : null,
      evolvedTo: after.index > before.index ? after.name : null,
      streakUp: streakUp && streak > 1 ? streak : 0,
    },
  };
}

// Mood of the owl, based on when you last studied. Does not change XP.
export function moodFor(state, date) {
  if (!state.lastDay) return "waiting";
  const gap = daysBetween(state.lastDay, dayKey(date));
  if (gap <= 0) return "happy";
  if (gap === 1) return "peckish";
  return "hungry";
}

export const MOOD_LINE = {
  waiting: "Finish a session and I hatch.",
  happy: "Fed today. Look at that posture.",
  peckish: "I could eat. One session is enough.",
  hungry: "I am hungry. Any timer will do, even 15.",
};
