# Planet Hush

A calm one-finger game. Spin a tiny planet so each house passes under the moon and its animal falls asleep.

40 planets, Android first, playable offline. Plain JavaScript and Canvas, wrapped with Capacitor. The full brief is in [PROJECT.md](PROJECT.md).

## Run

Needs Node 24 or newer. For the phone: Android SDK 37 and JDK 21 or newer.

| Command | What it does |
|---|---|
| `npm install` | Installs the packages (first time) |
| `npm run dev` | Plays in a browser at http://localhost:5178 |
| `npm test` | Checks the rules and plays all 40 planets automatically |
| `npm run phone` | Builds, installs and opens the debug app on a USB-connected phone |
| `npm run phone:test` | Plays on that phone and measures the frame rate |
| `npm run ui:test` | Awkward moments, 10 screen sizes, every sound and random tapping, in a hidden browser |
| `npm run phone:app` | Checks the back button, pausing and saved progress in the installed app |
| `npm run images` | Repaints the app icons and store images |
| `npm run sync` | Prepares a release build for Android Studio |

`npm run phone` reads the SDK folder from `android/local.properties` (`sdk.dir=...`) or `ANDROID_HOME`, and the JDK from Android Studio or `ANDROID_JDK`.

## Where things are

| File in `www/js` | Job |
|---|---|
| `planets.js` | The 40 planets, 8 worlds and all tuning values |
| `game.js` | Rules, timers, win check |
| `art.js` | Animals, houses, moon, sun |
| `scenes.js` | Backgrounds and weather |
| `map-art.js` | Scenery behind the planet map |
| `update.js` | Asks Google Play for a newer version |
| `draw.js` | Play screen and the three graphics settings |
| `input.js` | Drag and arrow keys |
| `audio.js` | Generated music and sounds |
| `screens.js` | Map, stars, coins, shop |
| `tutorial.js` | Animated lessons for each rule |
| `ads.js`, `ads-config.js` | Rewarded ads, ad IDs |
| `save-data.js`, `storage.js` | Saved progress, prices and coin rewards |
| `main.js` | Start-up, game loop, buttons, phone events |

## Ads

The app uses Google's public test ads. The real IDs are already filled in. For the version you publish, set `LIVE` to `true` in `www/js/ads-config.js`. Builds made with `npm run phone` always show test ads. Never tap live ads yourself.

## New versions

When Google Play has a newer version, the game shows an Update card on the planet map. "Later" hides it for three days. It works only in copies installed from Google Play, so test it there: install one version from internal testing, then upload another with a higher `versionCode`.

The privacy policy in Settings is taken from `docs/privacy.html` when the app is built. The web page and the app always use the same text.

## Graphics settings

| | Low | Medium | High |
|---|---|---|---|
| Resolution | 1x | 1.5x | 2x |
| Glow and light gradients | - | yes | yes |
| Breathing animals, smoke, sleep sparkles | - | yes | yes |
| Weather (petals, snow, fireflies...) | - | some | more |
| Twinkling stars, moon dust | - | - | yes |

Until the player picks one, the game chooses from the phone's memory and processor, and steps down if frames stay slow.
