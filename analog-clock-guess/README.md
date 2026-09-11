# Clock Guess

Read the analog clock, type the time. Browser game, packaged for Android with Capacitor.

## Play

```sh
npm install
npm run dev
```

Tap the clock to start. Five rounds, three hearts, one minute per round — the sweeping
seconds hand *is* the countdown.

- Type four digits and the answer submits itself. `0141` and `141` + ✅ both mean 1:41.
- Within five minutes of the real time counts as correct; exactly right is *perfect*.
- Faster and more accurate answers score more. Correct streaks and perfect streaks multiply.
- Three wrong answers, or one round timed out, ends that player's game.

Options (difficulty, player count) appear on the start screen after the first finished game.
Five perfect rounds unlock **survival**: no hearts, five seconds a round, and the run ends the
moment an answer is not exact.

### Difficulties

| Level | What you can see |
|---|---|
| Beginner | every mark, no numbers |
| Medium | hour marks only |
| Hard | 12, 3, 6 and 9 only |
| Expert | just the hands |

### Debug

`?debug=1` shows the target time and cuts the waits (six-second rounds), which makes the
timeout and game-over paths quick to walk through by hand.

## Layout

```
src/core/     pure game math — time, grading, scoring, difficulty. No DOM, fully tested.
src/state/    the state machine, player roster, localStorage.
src/ui/       SVG clock, numpad, screens, overlays.
test/         node:test over src/core and src/state.
```

`src/core/config.js` holds every tunable: timings, tolerance, scoring weights, turn colors.

## Commands

```sh
npm run dev        # vite dev server
npm test           # node:test, no browser needed
npm run build      # static bundle in dist/
npm run preview    # serve the built bundle
```

## Android

The web build is packaging-agnostic; Capacitor only wraps `dist/`.

```sh
npx cap add android      # once per clone — android/ is generated, not committed
npm run build:android    # vite build + cap sync
npm run open:android     # open in Android Studio
```

Or straight to an APK:

```sh
cd android && ./gradlew assembleDebug
```

Requires the Android SDK and a **JDK 21** (a JRE is not enough — Gradle needs `javac`).
Launcher icons for the native app are not generated here; `@capacitor/assets` handles that
when you have artwork.
