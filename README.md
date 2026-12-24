# Hoot

A focus timer that hatches an owl.

You pick 15, 25 or 45 minutes and start. Every finished session feeds the owl and moves it up a stage: Egg, Hatchling, Owlet, Owl, Sage Owl. Skip a day and it gets hungry. Study that day and it stays fed.

No account, no server, no tracking. Everything stays in your browser, and it works offline as an installed app.

## Why

Most study timers count minutes and forget you the next day. Hoot gives the minutes somewhere to go. The owl is the streak: it is easy to ignore a number, and harder to ignore a small creature that gets hungry while you scroll.

## What it does

- 15 / 25 / 45 minute focus timer with a ring around the owl
- XP equals focused minutes; five stages from Egg to Sage Owl
- Daily streak that grows when you study on back to back days and resets after a gap
- Mood line that changes with the days since your last session
- Pixel art owl drawn on a canvas, with idle bob, blinking and a hop when a session ends
- Soft three note chime when the timer ends
- Installable PWA: add to home screen, runs offline
- One tap "Start over" to reset the egg

## Run it

It is plain HTML, CSS and JavaScript with no build step.

```bash
python3 -m http.server 4173
# open http://localhost:4173
```

## Tests

The game rules live in `logic.js` with no DOM and no timers, so they run in Node.

```bash
npm test
```

13 tests cover stage thresholds, streak rules across days and month ends, stage jumps, mood decay, input immutability and rejected input.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole screen |
| `styles.css` | Night sky palette and layout |
| `app.js` | Timer, canvas owl, storage, PWA setup |
| `logic.js` | Pure rules: stages, XP, streak, mood |
| `sprites.js` | 16x16 pixel sprites for the egg, chick, owl and hat |
| `sw.js` | Offline cache |
| `tests/logic.test.js` | Rule tests |

## Tech

Vanilla ES modules, Canvas 2D, Web Audio, localStorage, a service worker, two web fonts (Pixelify Sans and Figtree) loaded from Google Fonts. No dependencies.

## License

MIT
