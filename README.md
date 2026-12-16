# Waterloo Rush

The 07:30 at London Waterloo. A first-person power-walking race from the train to the Tube.

## Run it

```bash
npm install
npm run dev
```

The leaderboard works locally too, but its scores are only kept until the dev server stops.

- `npm test` runs the tests.
- `npm run build:web` builds the site into `dist/`.
- `npm run build` also makes the single-file offline version, which has no leaderboard.

## Deploy on Vercel

1. Import this repository. The build settings come from `vercel.json`.
2. In the project's **Storage** tab, add **Upstash for Redis** and connect it to the project. This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. Redeploy, so the leaderboard picks up those variables.

Without the database the game still runs, and the leaderboard says it is unavailable.

## How the leaderboard works

The game sends the player's inputs, not their time. `api/scores.js` replays those inputs through the same race code and works out the time itself. If you change `game/src/course.js` in a way that affects race times, change `KEY` in `server/leaderboard.js` to start a new board.
