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
