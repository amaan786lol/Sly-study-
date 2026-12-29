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
| `src/skins.js`, `src/skinshop.js` | The 13 skins, volts (earned by playing) and the skin shop |
| `src/fx.js`, `src/audio.js` | Effects and sound |
| `src/main.js` | Camera, controls, menus, heads-up display |
| `post/` | Cover, screenshots and text for publishing |

Online play connects players directly and uses the free public PeerJS server to find each other. One player's browser hosts the match, so it suits friendly games, not cheat-proof ranked play.

Uses three.js and PeerJS (both MIT, licences in `vendor/`).

## Phone and PC

The menu has a Phone / PC switch (it follows what you use: touch, or mouse and keyboard; Settings can pin one). Phone mode adds the thumb controls, auto-fire, aim help and automatic bridges. `icon-phone.png` and `manifest.json` are for adding a hosted copy to a phone's home screen.

## Apps

`apps/build.sh` packs this same game as a Windows installer (Electron) and an Android APK (one WebView, no Gradle). Its first lines list the tools it needs. The Android signing key is not in this repository: every update must be signed with the key used for 1.0.0, and `versionCode` in the manifest has to go up. Fonts are Saira and Saira Condensed (SIL Open Font License, `fonts/OFL.txt`).
