# Football Chat

Type a question about a club, like "Arsenal latest news", "Real Madrid injuries" or "Liverpool next game". You get live:

- News, plus injury-related news
- Upcoming games and results, including European cup games
- Season stats: record, form, top scorers, assists, shots, cards, and the last match's box score
- The league table and the full squad (sortable)

## Run

```
node server.js
```

Then open http://localhost:3000. It needs Node 18 or newer and has no dependencies.

Data comes from ESPN's public JSON feeds, so it covers 16 leagues: England (top 2 divisions), Spain, Germany, Italy, France, Netherlands, Portugal, Scotland, Turkey, Belgium, the US, Mexico, Brazil, Argentina and Saudi Arabia.
The feed has no official injury list for football, so the Injuries tab shows recent articles that mention injuries.

## Put it on your phone

Your phone needs a public web address for the app, so deploy it once. This uses Render's free plan:

1. Sign in at render.com with GitHub, then click **New → Blueprint** and pick this repo. It reads `render.yaml`.
2. Click **Apply**. A few minutes later you get a link like `https://football-chat.onrender.com`.
3. Open that link on your phone:
   - **iPhone (Safari):** tap Share, then **Add to Home Screen**.
   - **Android (Chrome):** tap ⋮, then **Install app** or **Add to Home screen**.

It now has its own icon and opens full screen. Render's free plan sleeps when unused, so the first question after a break takes about 30 seconds.
