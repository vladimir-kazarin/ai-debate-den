# Pip & Hazel's Debate Den 🦊🦉

A cozy little app where two AI personas — Pip the Fox (for) and Hazel
the Owl (against) — debate whatever topic you type in, six turns
total. When they're done, you pick the winner.

## Setup

1. `npm install`
2. `cp .env.example .env` and add your `ANTHROPIC_API_KEY`
   (get one at https://console.anthropic.com/)
3. `npm start` (runs the backend on :3001 and the frontend on :5173
   together), or run `npm run server` and `npm run dev` in separate
   terminals.
4. Open http://localhost:5173

## How it works

- Type a topic and start the debate.
- Pip and Hazel take turns: opening, rebuttal, closing (6 turns total),
  streamed live as each is generated.
- Once the debate ends, pick who won — the app keeps a running tally
  between the two of them in your browser's local storage.

## Notes

- Your `ANTHROPIC_API_KEY` is only ever used server-side.
- No accounts, no server-side persistence — the win tally lives only
  in your browser.

## Deploy (Fly.io)

Live at https://ai-debate-den.fly.dev/. The server serves the built
frontend itself in production (`npm run build` → `dist/`), and
`/api/debate` is rate-limited to 5 debate-starts per IP per hour since
each one calls the paid Anthropic API.

To redeploy after changes:

```
fly deploy --app ai-debate-den
```

To update the API key:

```
fly secrets set ANTHROPIC_API_KEY=... --app ai-debate-den
```
