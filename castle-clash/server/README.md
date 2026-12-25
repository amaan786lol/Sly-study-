# Online play server

Passes messages between phones in the same game. Stores nothing. Also shows the privacy page at `/privacy`.

    npm install
    npx wrangler dev      # try it here, then: node ../tools/test-server.mjs http://localhost:8787
    npx wrangler deploy   # put it online (needs a free Cloudflare account)

Then put its address in `../android/gradle.properties` as `onlineServer` and rebuild the app.
Free plan: roughly 25 hours a day of two-player matches, or 6 hours of full 8-player ones, all games added together.
