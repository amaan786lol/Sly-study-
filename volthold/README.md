# Volthold

3v3 robot battles on floating islands, in the browser. No build step: serve this folder and open `index.html`.

    python3 -m http.server 8000

| File | What it does |
|---|---|
| `src/rules.js` | Numbers, map, building rules, movement, collision |
| `src/game.js` | The match: health, weapons, cores, shop, syncing |
| `src/bots.js` | Bot decisions |
| `src/net.js` | Online play (PeerJS on websites, shared room on Claude pages) |
| `src/robot.js`, `src/castle.js`, `src/world.js`, `src/kit.js` | 3D models, all made in code |
| `src/maps.js` | The ten arenas: islands, cover, bot routes, colours |
| `src/admin.js` | The owner's admin panel. Opens with a code (only its hash is stored). Powers never apply online |
| `src/powers.js` | The power of each skin, by skin name. Bots get a weaker version |
| `src/career.js` | Player level, daily missions, daily gift and the level report after a match |
| `src/movie.js` | The film player (actors, gestures, cameras, props) and the movie of every chapter |
| `src/story.js` | The story of Zay, Amaan and MN: chapters, scenes, rewards |
| `src/skins.js`, `skins2.js`, `skins3.js`, `skins4.js`, `duo.js`, `amaan.js`, `skinshop.js` | The 41 skins (Zay and MN are in `duo.js`, Amaan in `amaan.js`), volts and the skin shop. New skins go at the end of the list |
| `src/newyear.js` | New Year night, fireworks and gift. Switches itself on from 31 December to 7 January |
| `src/tester.js` | Report button, frame counter and checklist. Only the tester apps switch these on |
| `src/shapes.js` | Sculpting helpers for skins |
| `src/fx.js`, `src/audio.js` | Effects and sound |
| `src/main.js` | Camera, controls, menus, heads-up display |
| `post/` | Cover, screenshots and text for publishing |

Online play connects players directly and uses the free public PeerJS server to find each other. One player's browser hosts the match, so it suits friendly games, not cheat-proof ranked play.

Uses three.js and PeerJS (both MIT, licences in `vendor/`).

## Phone and PC

The menu has a Phone / PC switch (it follows what you use: touch, or mouse and keyboard; Settings can pin one). Phone mode adds the thumb controls, auto-fire, aim help and automatic bridges. `icon-phone.png` and `manifest.json` are for adding a hosted copy to a phone's home screen.

## Sending a change to the app

The Android app (1.2.0 and later) looks for a newer game when it opens or comes back to the front. To send a change to every phone:

    node volthold/apps/live.mjs      # raises the build number and lists the files
    git commit and push to the branch claude/jolly-ptolemy-8mioxc

The branch address is inside every installed app (`SOURCE` in `MainActivity.java`), so do not delete or rename that branch, and only push work there that is ready to play. GitHub can take about 5 minutes to show a push. A changed game needs no new APK; only changes in `apps/android` do. The Settings page shows the build number.

## Apps

`apps/build.sh` packs this same game as a Windows installer (Electron) and an Android APK (one WebView, no Gradle). Its first lines list the tools it needs. Add `tester` as the last argument for **Volthold Tester**: the same game as a separate app with a yellow icon, its own saves, the report button and the powers without a code. Do not put the tester app in the store. Both apps update the game by themselves from `live.txt` (`Live.java` on Android, `apps/windows/live.js` on PC). The Android signing key is not in this repository: every update must be signed with the key used for 1.0.0, and `versionCode` in the manifest has to go up. Fonts are Saira and Saira Condensed (SIL Open Font License, `fonts/OFL.txt`).
