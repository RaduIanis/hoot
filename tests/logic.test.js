import { test } from "node:test";
import assert from "node:assert/strict";
import { newState, completeSession, stageFor, moodFor, dayKey, daysBetween, STAGES, MOOD_LINE } from "../logic.js";

const d = (s) => new Date(s + "T10:00:00");

test("new state starts as an egg with nothing done", () => {
  const s = newState();
  assert.equal(stageFor(s.xp).index, 0);
  assert.equal(stageFor(s.xp).name, "Egg");
  assert.equal(moodFor(s, d("2026-12-24")), "waiting");
});

test("a finished session adds its minutes as xp and hatches the egg", () => {
  const { state, event } = completeSession(newState(), 25, d("2026-12-24"));
  assert.equal(state.xp, 25);
  assert.equal(state.minutes, 25);
  assert.equal(state.sessions, 1);
  assert.equal(event.xpGain, 25);
  assert.equal(event.evolvedFrom, "Egg");
  assert.equal(event.evolvedTo, "Hatchling");
  assert.equal(event.streakUp, 0);
});

test("input state is never mutated", () => {
  const s = newState();
  completeSession(s, 25, d("2026-12-24"));
  assert.deepEqual(s, newState());
});

test("stages unlock at their thresholds", () => {
  assert.equal(stageFor(0).name, "Egg");
  assert.equal(stageFor(24).name, "Egg");
  assert.equal(stageFor(25).name, "Hatchling");
  assert.equal(stageFor(79).name, "Hatchling");
  assert.equal(stageFor(80).name, "Owlet");
  assert.equal(stageFor(200).name, "Owl");
  assert.equal(stageFor(450).name, "Sage Owl");
  assert.equal(stageFor(9999).next, null);
  assert.equal(stageFor(9999).progress, 1);
});

test("stage progress is a fraction of the gap to the next stage", () => {
  assert.equal(stageFor(25).progress, 0);
  assert.equal(stageFor(52.5).progress, 0.5);
  assert.equal(stageFor(25).next, "Owlet");
  assert.equal(stageFor(25).toNext, 55);
});

test("a second session on the same day keeps the streak at 1", () => {
  const first = completeSession(newState(), 15, d("2026-12-24")).state;
  const second = completeSession(first, 15, d("2026-12-24"));
  assert.equal(second.state.streak, 1);
  assert.equal(second.event.streakUp, 0);
  assert.equal(second.state.sessions, 2);
});

test("studying on the next day raises the streak", () => {
  const day1 = completeSession(newState(), 25, d("2026-12-23")).state;
  const day2 = completeSession(day1, 25, d("2026-12-24"));
  assert.equal(day2.state.streak, 2);
  assert.equal(day2.event.streakUp, 2);
  assert.equal(day2.state.best, 2);
});

test("a skipped day resets the streak to 1", () => {
  const day1 = completeSession(newState(), 25, d("2026-12-21")).state;
  const day3 = completeSession(day1, 25, d("2026-12-24"));
  assert.equal(day3.state.streak, 1);
  assert.equal(day3.state.best, 1);
});

test("a big session can jump two stages in one go", () => {
  let s = newState();
  s = completeSession(s, 25, d("2026-12-23")).state; // 25, Hatchling
  s = completeSession(s, 45, d("2026-12-24")).state; // 70, still Hatchling
  const jump = completeSession(s, 45, d("2026-12-24")); // 115, Owlet
  assert.equal(jump.event.evolvedFrom, "Hatchling");
  assert.equal(jump.event.evolvedTo, "Owlet");
});

test("mood follows the days since the last session", () => {
  const s = completeSession(newState(), 25, d("2026-12-23")).state;
  assert.equal(moodFor(s, d("2026-12-23")), "happy");
  assert.equal(moodFor(s, d("2026-12-24")), "peckish");
  assert.equal(moodFor(s, d("2026-12-25")), "hungry");
  for (const key of Object.keys(MOOD_LINE)) assert.ok(MOOD_LINE[key].length > 5);
});

test("day keys and gaps cross month and year ends", () => {
  assert.equal(dayKey(new Date(2026, 11, 24, 0, 5)), "2026-12-24");
  assert.equal(daysBetween("2026-12-31", "2027-01-01"), 1);
  assert.equal(daysBetween("2026-02-28", "2026-03-01"), 1);
  assert.equal(daysBetween("2026-12-24", "2026-12-24"), 0);
});

test("zero or negative minutes are rejected", () => {
  assert.throws(() => completeSession(newState(), 0, d("2026-12-24")));
  assert.throws(() => completeSession(newState(), -5, d("2026-12-24")));
});

test("every stage is reachable and ordered", () => {
  for (let i = 1; i < STAGES.length; i++) assert.ok(STAGES[i].at > STAGES[i - 1].at);
  assert.equal(stageFor(STAGES[STAGES.length - 1].at).index, STAGES.length - 1);
});
