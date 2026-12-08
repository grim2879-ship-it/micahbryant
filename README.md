# micahbryant.netlify.app

Static site. No build step. Netlify publishes this folder on every change to `main`.

## Weekly update
- `weekly.js` is the only file that changes each week: the date, the stories (one line per journey), this week's mortgage rate, the number board and the economic calendar.
- It feeds `market.html` (This week), `news.html` (News and calendar), `invest-path.html` and `my-plan.html`.
- Every Sunday a scheduled task drafts it on a branch and opens a pull request.
- Netlify builds a preview link for the pull request. Check it, then merge to publish.
- Rules: say what changed, with sources. No predictions, no buy/sell, no tickers.

## Other settings
- `config.js`: Calendly link, YouTube, MailerLite, licensed states.
- `paths.js`: the steps for each journey. Changes rarely. A step is marked done automatically when the visitor has used its tool (see `MB.STEP` in `shared.js`).
- `tools.js`: the quick calculator library (calculators.html). Each tool is tagged with the six stops and the quarters it fits. `weekly.js` `tool` picks the one shown on This week; without it, the quarter's list rotates. No product projections (no IUL growth or crediting rates) on the public site.
- `news.js`: the calendar page's logic. Add `?now=2026-11-25T09:15:00-05:00` to news.html to preview it as of a given time.

## Point A to point B (the ladder)
- `ladder.js` shows the six stops ("Where are you now?") on the home page (`#start`) and at the top of Your plan. Picking a stop shows point B, three moves, one quick calculator for today, and that stop's booking line.
- The stop text lives in `tools.js` `STOPS`: `n`, `f` (how it feels), `hook` (booking line, draft pending compliance approval), `to` (point B) and `moves`. `BEST` is the calculator for each stop.
- A move is ticked once its tool has a saved result. Every tool's results box shows the visitor's stop and next stop.
- The booking page reads `?stop=` (or the saved stop), shows "what we'll work on", and passes `utm_content=stop-N` plus any name and email the visitor already gave to Calendly.

## Videos
- `config.js` `videos`: newest first, `{ id, title, stop, short }`. They show on the home page (Watch) and This week, and a video with a `stop` appears in that stop of the ladder ("Watch first"). Only add Experior-approved videos.
- Or set `youtubeChannelId` (starts with UC) and the newest uploads show automatically. A `videos` list takes priority.
- `videos.js` shows a thumbnail first and loads the player on click, so pages stay fast.

## Reflect: money journal and conversation cards
- `reflect.js` holds the journal prompts (by stop) and the four card decks. Questions only: no advice, no products.
- `journal.html`: one question a day for the visitor's stop. Entries stay in the visitor's browser and are never sent anywhere.
- `cards.html`: decks for just me, couples and family, business owners, and the self-employed. "Write about this one" opens the journal with that card.
