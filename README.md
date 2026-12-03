# Attendance Bunker

**How many classes can you actually skip?** A single-page attendance calculator that answers the one question every student asks on a cold morning.

Live: https://muhammadmudasir-gif.github.io/attendance-bunker/

## What it does

- **Per subject:** log classes held and attended, see the current percentage, and get a plain-English verdict.
- **Bunker:** the number of classes you can still miss and land exactly on your target.
- **Recovery:** if you are already below target, the number of classes you must attend back to back to climb out.
- **Overall summary:** total percentage, total classes, remaining bunker across all subjects, and how many subjects are at risk.
- **Adjustable target:** 75% by default, because that is the usual cutoff. Change it once and every number recalculates.
- **Undo:** every mark keeps a small history, so a mistyped absence is one click away from gone.
- **Export / import JSON:** move your semester between devices. No account needed.
- **Print stylesheet:** prints clean, without the buttons.

## The maths

With `a` attended, `h` held and target `t` (as a fraction):

| Question | Formula |
| --- | --- |
| Current percentage | `a / h` |
| Classes you can still skip | `floor(a / t - h)` |
| Classes needed to recover | `ceil((t*h - a) / (1 - t))` |

The recovery formula is the one people get wrong. Attending a class does not only add to the numerator, it also adds to the denominator, so a single class never fixes a deep hole. At 12 of 17 (70.6%) with a 75% target, you need 3 consecutive classes to reach exactly 75%.

Percentages also move faster than they feel: 12 of 15 is 80%, but two absences later you are at 12 of 17, which is 70.6%. Two classes cost 9.4 points.

## Build notes

- Vanilla JavaScript, one HTML file, one stylesheet, one script. No framework, no build step, no dependencies at runtime.
- No backend, no API keys, no analytics. State lives in `localStorage` under `attendance-bunker-v1`.
- All rendering is done with `createElement` and `textContent`, so subject names can never be interpreted as markup.
- Design: neo-brutalist print. Paper background, 3px black rules, hard offset shadows, tomato red for risk, moss green for safe, monospace numerals. Deliberately not the dark cyan look of my other projects.

## Run it

Open `docs/index.html` in a browser. That is the whole install.

## Tests

`test.js` is a jsdom suite covering the maths, the UI wiring, the target clamp, and persistence:

```bash
npm install jsdom          # once
node domtest.js docs test.js
```

14 checks, including the edge case of a 100% target (no finite number of skips) and a blank-name submit.

## Licence

MIT.
