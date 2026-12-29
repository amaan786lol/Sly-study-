# Putting Volthold on Google Play

You need a **Google Play Console** (developer) account. That is not the normal account you download apps with. It costs $25 once, the owner must be 18 or older, and Google checks ID: https://play.google.com/console

## Steps

| # | In Play Console | What to do |
|---|---|---|
| 1 | Create app | Name `Volthold`, English, **Game**, **Free** |
| 2 | Test and release > Internal testing | Create a release and upload `Volthold-GooglePlay.aab`. Keep Play App Signing on. Install it on your own phone from the link it gives you |
| 3 | Dashboard > Set up your app | Use the answers below |
| 4 | Main store listing | Paste the text below, add the pictures from this folder |
| 5 | Closed testing | Personal account made after 13 November 2023: at least 12 people must join and stay in for 14 days in a row |
| 6 | Production | Apply for access, then publish |

If you do not see step 5 as a requirement, your account is older or a business one, and you can go straight to production.

## Store text

**App name:** Volthold

**Short description** (80 max)
3v3 robot battles on floating islands. Guard your core, break theirs.

**Full description**
Two squads, two floating forts, one long drop.

Lay light bridges across the gap, break the other squad's power core, and finish them before they finish you. While your core is up you respawn. Once it is gone, you don't.

ROBOTS YOU DESIGN
Pick a frame, head, shoulders, legs and back, then paint it with your own colours, finishes and patterns.

13 SKINS TO EARN
Play matches, earn volts, and spend them in the skin shop. Dress up as a deep-sea diver, a dragon or a pirate, or save for King Zay in solid gold. His rival, the Mechanical Nomad, will come for the crown. Every skin has three levels, and skins never make you stronger.

MADE FOR THUMBS
Move with your left thumb, look with your right. Auto-fire, aim help and self-building bridges keep it simple, and you can switch each one off.

FIGHT FOR THE CORE
Four weapons, light bridges, ramps, walls and turrets. Grab crystals, spend alloy in the shop, and push before both cores burn out.

ONLINE OR OFFLINE
Jump into a public 3v3, or make a private room and share a 4-letter code. Bots fill empty seats, and you can play against bots with no internet at all.

No ads. No purchases. No account.

**Category:** Action

**Pictures:** `icon-512.png`, `feature-1024x500.png`, and the seven screenshots

## Suggested form answers

You are the one signing these, so read them and change anything that is not true for you.

| Form | Answer |
|---|---|
| Privacy policy | A public web address showing `privacy.html` |
| Ads | No ads |
| App access | Everything is available without special access |
| Target age | 13 and over. Including younger children adds the Families rules |
| Content rating | Game. Fantasy violence between robots, no blood. Players can interact online: yes. Chat: no. Shares location: no. Purchases: no |
| Data safety: collects or shares data | Yes, only for online play |
| Which data | Name (the nickname, shown only in private rooms) and other in-app actions (moves in the match) |
| How it is used | App functionality only. Processed ephemerally: yes. Optional: yes |
| Encrypted in transit | Yes |
| Account creation | None |
| Government, financial, health, news app | No |

## Good to know

- The package name is `volthold.game`. It can never change after the first upload.
- Every update needs a higher version code and the same private signing key.
- Google signs the store copy with its own key. Anyone who installed the APK by hand has to uninstall it before installing from the store.
