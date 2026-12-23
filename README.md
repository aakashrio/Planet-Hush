# Planet Hush

A calm one-finger game. Spin a tiny planet so each house passes under the moon and its animal falls asleep.

20 planets, Android first, playable offline. Plain JavaScript and Canvas, wrapped with Capacitor. The full brief is in [PROJECT.md](PROJECT.md).

## Run

Needs Node 24 or newer. For the phone: Android SDK 37 and JDK 21 or newer.

| Command | What it does |
|---|---|
| `npm install` | Installs the packages (first time) |
| `npm run dev` | Plays in a browser at http://localhost:5178 |
| `npm test` | Checks the rules and plays all 20 planets automatically |
| `npm run phone` | Builds, installs and opens the debug app on a USB-connected phone |
| `npm run phone:test` | Plays on that phone and measures the frame rate |
| `npm run phone:app` | Checks the back button, pausing and saved progress in the installed app |
| `npm run images` | Repaints the app icons and store images |
| `npm run sync` | Prepares a release build for Android Studio |

`npm run phone` reads the SDK folder from `android/local.properties` (`sdk.dir=...`) or `ANDROID_HOME`, and the JDK from Android Studio or `ANDROID_JDK`.

## Where things are

| File in `www/js` | Job |
|---|---|
| `planets.js` | The 20 planets and all tuning values |
| `game.js` | Rules, timers, win check |
| `art.js` | Animals, houses, moon, sun |
| `draw.js` | Play screen and the three graphics settings |
| `input.js` | Drag and arrow keys |
| `audio.js` | Generated music and sounds |
| `screens.js` | Map, stars, hints |
| `save-data.js`, `storage.js` | Saved progress |
| `main.js` | Start-up, game loop, buttons, phone events |

## Graphics settings

| | Low | Medium | High |
|---|---|---|---|
| Resolution | 1x | 1.5x | 2x |
| Glow and light gradients | - | yes | yes |
| Breathing animals, sleep sparkles | - | yes | yes |
| Twinkling stars, moon dust | - | - | yes |

Until the player picks one, the game chooses from the phone's memory and processor, and steps down if frames stay slow.
