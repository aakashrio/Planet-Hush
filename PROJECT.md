# Planet Hush

Project brief for the IDE and its AI coding agent. Read this before changing any code.

## 1. Summary

- **What:** a calm, one-finger casual game. The player spins a tiny planet to bring each house under the moon, so the animal there falls asleep.
- **Platform:** Android first, through Google Play.
- **Audience:** teens and adults worldwide who want to relax. It is not a children's app.
- **Session length:** about 3 minutes.
- **Income:** Google AdMob, mostly optional rewarded ads.
- **Budget:** no server and no monthly running cost.

### App name

| Where | Value |
|---|---|
| App name, shown under the icon | `Planet Hush` |
| Play Store title | `Planet Hush: Cozy Moon Game` (27 of 30 characters) |
| Package name | `com.planethush.game` (cannot be changed after the first upload) |
| Project folder | `planet-hush` |

The name was checked with a web search only. Before release, also check the Play Store app and the trademark databases (IP India, USPTO, EUIPO).

## 2. Rules that must not change

1. One-finger control only.
2. No backend, login, database or paid API.
3. The game must be playable offline. If an ad cannot load, the game carries on normally.
4. Never show an ad during play or at the start of a planet.
5. Use as little text as possible, so the game works in any country.
6. All art is original and drawn in code. Do not add images or sounds without a commercial-use licence.
7. Introduce at most one new rule at a time.

## 3. Tech stack

| Part | Tech |
|---|---|
| Game logic | Plain JavaScript (ES modules) |
| Drawing | HTML Canvas 2D |
| Menus and text | HTML + CSS |
| Sound | Web Audio API, generated in code |
| Android wrapper | Capacitor |
| Ads | `@capacitor-community/admob` |
| Saved progress | `@capacitor/preferences` |
| Android build | Android Studio, signed `.aab` |

Not needed: React, Express, MongoDB, Firebase, Unity, Phaser.

Keep the AdMob plugin's major version compatible with the installed Capacitor version. Check the plugin's README before installing.

## 4. Current status

The original prototype file was not available, so the game was written from this brief.

**Done**

- [x] 40 planets in 8 worlds, each with its own background, and 7 animals
- [x] Cloud, frog, sun, wind and raccoon rules, each with an animated lesson
- [x] Planet map, star rating, pause, saved progress
- [x] Coins and a shop with three helpers, paid with coins or a rewarded ad
- [x] AdMob rewarded ads with Google's **test** IDs, and the consent request
- [x] Settings: sound, music, vibration, graphics (low, medium, high), how to play, privacy policy, reset
- [x] Painted planet map with one scene for each world
- [x] Update card when Google Play has a newer version
- [x] Generated music and sounds
- [x] Android project, icon and splash screen

**Not built yet:** the once-a-day interstitial, live ad IDs, bonus planets.

## 5. How the game works

1. Drag to spin the planet around its centre.
2. The moon is fixed at the top. A house within the moonlight starts filling its sleep ring.
3. After 2.6 seconds in the moonlight, the animal sleeps and its window goes dark.
4. Outside the moonlight, an unfinished sleep ring slowly empties.
5. Spinning too fast wakes the sleeping animal nearest the moon.
6. The planet is complete when every animal is asleep.

### Tuning values

These are constants at the top of the script.

| Constant | Value | Meaning |
|---|---|---|
| `BEAM` | 0.42 rad | Half-width of the moonlight |
| `SLEEP` | 2.6 s | Time needed to fall asleep |
| `TOO_FAST` | 2.3 rad/s | Spin speed that wakes an animal |
| `CROAK` | 6 s | Time between croaks of an awake frog |
| `SUN` | 0.34 rad | Half-width of the sunlight |
| `WARM` | 5.5 s | Time in the sun before a sleeper wakes |

The sleep ring fills only while the spin speed is below 60% of `TOO_FAST`.

### Special rules

| Rule | Behaviour |
|---|---|
| Cloud | Crosses the moon about every 7.7 s. Sleep progress pauses while the moon is hidden, and is not lost |
| Frog | While awake, it croaks and wakes one sleeping neighbour |
| Sun | Fixed at the bottom. It slowly warms and wakes a sleeper left there |
| Wind | A gust pushes the planet, left and right in turn. It never counts as spinning too fast |
| Raccoon | Falls asleep only when every other animal is asleep |

### Helpers and coins

Defined in `save-data.js`. A new player starts with one of each helper.

| Helper | Price | Effect |
|---|---|---|
| Moonlight | 40 | Sleep comes twice as fast for 20 seconds |
| Blanket | 50 | Stops the next wake-up |
| Lullaby | 70 | The awake animal nearest the moon sleeps at once |

| Coins for | Amount |
|---|---|
| Finishing a planet, every time | 5 per star |
| First finish | 20 extra |
| Each star not earned before | 10 extra |
| Watching an ad in the shop | 40 |

### Planets

Later planets also change the tuning values (see `tune` in `planets.js`): a faster wake-up limit, narrower moonlight and a longer time to fall asleep. The five prototype planets keep their names, animals and rules, and are spread along the difficulty curve.

| # | Name | Animals, in order | Special rules |
|---|---|---|---|
| 1 | Meadow | fox, bunny, bear, cat | None |
| 2 | Clover | bunny, cat, fox, owl, bear | None |
| 3 | Ember | owl, fox, cat, bunny, bear | cloud |
| 4 | Willow | bear, bunny, owl, cat, fox, bunny | cloud |
| 5 | Coral | cat, owl, bunny, fox, bear, cat | cloud |
| 6 | Lagoon | bear, owl, frog, bunny, fox, cat | frog |
| 7 | Fern | fox, frog, cat, bear, owl, bunny | frog, cloud |
| 8 | Marsh | frog, bunny, owl, frog, cat, bear, fox | frog |
| 9 | Dune | fox, owl, cat, bear, bunny | sun |
| 10 | Saffron | cat, bear, fox, bunny, owl, cat | sun, cloud |
| 11 | Canyon | owl, frog, bear, fox, cat, bunny | sun, frog |
| 12 | Frost | bear, frog, fox, owl, bunny, cat, bear | frog, cloud |
| 13 | Blossom | bunny, cat, owl, bear, fox, bunny, owl | sun, cloud |
| 14 | Aurora | bunny, frog, fox, owl, frog, bear | cloud, sun, frog |
| 15 | Tundra | frog, bear, cat, owl, frog, fox, bunny | cloud, sun, frog |
| 16 | Amber | fox, cat, frog, bunny, bear, owl, frog | cloud, sun, frog |
| 17 | Violet | owl, frog, cat, fox, bunny, frog, bear, cat | cloud, sun, frog |
| 18 | Obsidian | bear, cat, frog, owl, bunny, fox, frog, bunny | cloud, sun, frog |
| 19 | Comet | frog, fox, owl, frog, bunny, cat, frog, bear | cloud, sun, frog |
| 20 | Stardust | frog, cat, bear, frog, owl, fox, frog, bunny | cloud, sun, frog |
| 21 | Breeze | fox, bunny, cat, owl, bear | wind |
| 22 | Kite | cat, bear, owl, fox, bunny, cat | wind, cloud |
| 23 | Heather | owl, frog, bunny, cat, fox, bear | wind, frog |
| 24 | Sail | bear, cat, fox, bunny, owl, fox, cat | wind, cloud |
| 25 | Summit | fox, owl, bunny, cat, bear, owl, bunny | wind, sun, cloud |
| 26 | Hollow | raccoon, fox, bunny, owl, bear | raccoon |
| 27 | Thicket | cat, frog, bear, raccoon, fox, bunny | raccoon, frog |
| 28 | Bramble | bunny, raccoon, owl, cat, bear, fox, bunny | raccoon, wind, cloud |
| 29 | Moss | frog, cat, owl, raccoon, bear, fox, bunny | raccoon, frog, cloud |
| 30 | Lantern | fox, bear, raccoon, bunny, cat, raccoon, owl | raccoon, sun, cloud |
| 31 | Drift | owl, frog, fox, bear, cat, bunny, owl | wind, sun, frog |
| 32 | Echo | frog, bear, raccoon, cat, fox, frog, bunny | raccoon, frog, cloud, wind |
| 33 | Tide | bunny, frog, owl, cat, raccoon, fox, bear | raccoon, frog, sun, cloud |
| 34 | Cavern | frog, fox, owl, bear, frog, cat, bunny | wind, frog, sun, cloud |
| 35 | Mirage | cat, frog, bear, raccoon, fox, frog, owl | raccoon, frog, sun, wind |
| 36 | Nebula | frog, bunny, fox, raccoon, cat, frog, bear | raccoon, frog, sun, cloud, wind |
| 37 | Orbit | bear, frog, cat, fox, owl, frog, bunny, raccoon | raccoon, frog, sun, cloud |
| 38 | Eclipse | fox, frog, bunny, raccoon, bear, frog, cat, owl | raccoon, frog, sun, cloud, wind |
| 39 | Solstice | frog, cat, raccoon, frog, bear, owl, frog, fox | raccoon, frog, sun, cloud, wind |
| 40 | Hush | frog, raccoon, bunny, frog, owl, raccoon, frog, bear | raccoon, frog, sun, cloud, wind |

### Stars

| Wake-ups | Stars |
|---|---|
| 0 | 3 |
| 1-2 | 2 |
| 3 or more | 1 |

## 6. Look

- Flat 2D, rounded shapes, no outlines.
- Sky from top to bottom: `#1d1747`, `#4a2f7a`, `#a9558c`, `#f08d86`, `#ffc79c`
- Dark text and buttons: `#2b1646`
- Moon and light text: `#fff3df`
- Font: Fredoka. Bundle it in the app, because the prototype loads it from the internet.
- Respect the phone's reduced-motion setting.

## 7. Screens to build

```text
Planet map -> Play -> Score -> Continue -> (ad, if allowed) -> Planet map
```

- **Planet map:** shows planets, locks and best stars. The player picks the next planet here.
- **Play:** existing screen, plus the Moonlight Boost button on harder planets.
- **Score:** stars, Continue and Replay.

Remove the prototype's Skip button before release.

## 8. Features to build

### Moonlight Boost (done)

Built as one of the three helpers. The game is paused while the shop or an ad is open, and the reward is given only after the plugin reports that it was earned.

### Unlocks

- Every planet needed to finish the game must be reachable without watching an ad.
- Rewarded ads may unlock extra animals or bonus planets.

### Saved data

Store as one JSON value on the phone:

```json
{
  "version": 1,
  "stars": { "Meadow": 3, "Ember": 2 },
  "unlocked": ["Meadow", "Ember", "Lagoon"],
  "sound": true,
  "lastInterstitialDate": "2026-12-23"
}
```

Use the phone's local date. If the data is missing or damaged, start with safe defaults.

## 9. Ads

| Moment | Ad type | Limit |
|---|---|---|
| Player taps Moonlight Boost | Rewarded | Player's choice |
| Player taps to unlock an extra | Rewarded | Player's choice |
| After Continue on the score screen, before the map | Interstitial | Once per day |

**Never** show ads on app launch, during play, or between tapping a planet and playing it. Do not use banners.

**Requirements**

- Use Google's official test ad units in development. Never tap live ads.
- Keep the App ID and ad unit IDs in one config file, with a clear test/live switch.
- Ask for consent where required, such as the EEA and UK, before requesting ads.
- Keep all ad code in `ads.js`. Game code should only call simple functions such as `showRewarded()`.
- After release, link the app to its store page in AdMob and publish `app-ads.txt` on the developer website.

## 10. Suggested folders

```text
planet-hush/
  PROJECT.md
  package.json
  capacitor.config.json
  www/
    index.html
    css/style.css
    fonts/
    js/
      main.js       start-up and game loop
      game.js       rules, timers, win check
      planets.js    planet data and tuning values
      draw.js       planet, houses, animals, sky
      input.js      drag and keyboard
      audio.js      generated sounds
      screens.js    map, score, buttons
      storage.js    saved progress
      ads.js        AdMob only
  android/          created by Capacitor
```

If plugins are imported from npm, use a small bundler such as Vite and point Capacitor's `webDir` at its output folder.

## 11. Build order

1. Put the prototype in `www/` and check that it plays the same.
2. Split it into the files above **without changing behaviour**.
3. Add saved progress and the planet map.
4. Add Capacitor and test on a real phone.
5. Add Moonlight Boost with a fake ad.
6. Replace the fake ad with AdMob test ads and add consent.
7. Tune difficulty and add more planets.
8. Prepare the store release.

Finish and test one step before starting the next.

### Setup commands

```bash
npm init -y
npm install @capacitor/core @capacitor/android @capacitor/preferences
npm install -D @capacitor/cli
npx cap init "Planet Hush" com.planethush.game --web-dir www
npx cap add android
npx cap sync android
npx cap open android
```

Confirm the package name before running `cap init`. It cannot be changed after the app is published.

## 12. Code notes

- The prototype contains `window.claude?.hot` code for its web preview. Remove it from the Android version.
- Keep movement based on elapsed time, not frame count.
- Pause the game and sound when the app goes to the background.
- Handle the Android back button: Play goes to the map, and the map exits the app.
- Draw the sky once and reuse it. Limit the canvas pixel ratio to 2.
- Keep buttons clear of the camera cut-out and gesture bar.

## 13. Release checklist

- [ ] Tested on a low-cost Android phone
- [ ] Works in airplane mode
- [ ] Skip button removed
- [ ] Font bundled
- [ ] Live ad IDs used only in the release build
- [ ] Privacy policy published
- [ ] Play Console forms completed: contains ads, Data safety, content rating, target audience
- [ ] Target audience and store page suit teens and adults
- [ ] "Planet Hush" checked in the Play Store app and trademark databases
- [ ] Closed testing done, if this Play account requires it
- [ ] Signing key backed up safely and not committed to Git
- [ ] Signed `.aab` uploaded

## 14. Later ideas

- Best friends: two animals that must sleep one after the other
- Shooting star: tap for a few seconds of extra moonlight
- A shareable picture of the sleeping planet

## 15. Still to decide

- Which extras rewarded ads unlock
