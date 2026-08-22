# AI Debate — Design Spec

Date: 2026-08-22

## Summary

A cute, cozy indie-style local web app. The user types a debate topic;
two AI agents with fixed personas take turns arguing opposing sides
using the Claude API. After the debate, the user picks a winner, and
the app tracks a running win tally between the two characters.

## Goals

- Feel warm, cozy, and a little playful — not a generic chat UI.
- Real, on-topic AI-generated arguments (not templated/canned text).
- Turns stream in live so the debate feels like it's unfolding.
- Simple enough to run locally with one API key and two `npm` commands.

## Non-goals

- No accounts, no multi-user support, no persistence beyond
  `localStorage` on the user's machine.
- No configurable personas/topics beyond what's specified here (fixed
  duo, fixed round count) — YAGNI for a v1.
- No automated test suite; this is a small, visually-driven app
  verified by manual run-through.

## Architecture

Two local processes:

- **Backend**: Node + Express. Holds `ANTHROPIC_API_KEY` server-side
  (read from `.env`, never sent to the client). Exposes:
  - `POST /api/debate` — body `{ topic: string }`. Starts a debate at
    a fixed 3 rounds (6 turns) and streams results back over
    Server-Sent Events as each turn completes generating.
- **Frontend**: Vite + vanilla JS/HTML/CSS single-page app. No
  framework — the UI surface is small enough that plain JS keeps this
  simple. Cozy visual style: warm pastel gradient background, rounded
  "paper" cards, soft drop shadows, a rounded cute Google Font
  (Fredoka), gentle fade/pop animations on new content.

Local dev: `npm run server` (Express on e.g. :3001) and `npm run dev`
(Vite on e.g. :5173, proxying `/api` to the backend). A `.env.example`
documents `ANTHROPIC_API_KEY`.

## Personas

- **Pip the Fox** 🦊 — warm amber/orange accent color. Argues *for*
  the topic. Energetic, optimistic, a little cheeky.
- **Hazel the Owl** 🦉 — deep indigo/plum accent color. Argues
  *against* the topic. Thoughtful, dry-witted, deliberate.

Each has a system prompt that:
- Establishes name, personality, and assigned stance (for/against the
  user's topic).
- Instructs the model to actually respond to the debate transcript so
  far (rebut specific points), not recite generic talking points.
- Keeps turns short: ~2-4 sentences, so the UI stays readable and the
  pace stays snappy.

Model: Claude Sonnet 5 via `@anthropic-ai/sdk`, moderate temperature
(~0.9) for personality/flavor, low max_tokens per turn (enough for
2-4 sentences).

## Debate flow

Fixed structure: 3 rounds each, alternating, 6 turns total.

1. Pip — opening
2. Hazel — opening
3. Pip — rebuttal
4. Hazel — rebuttal
5. Pip — closing
6. Hazel — closing

Each turn's prompt includes the topic, the persona's role/stance, and
the full transcript of prior turns (speaker-labeled) so each agent is
genuinely responding to the other, not generating in isolation.

## UI / UX

1. **Landing screen**: topic text input + "Start the debate!" button.
   The two character cards (portrait, name, color) shown facing off,
   like a match-up card. Start button disabled while topic is empty.
2. **Debate screen**: turns stream in as chat-bubble cards anchored to
   each character's side, auto-scrolling to the latest turn, gentle
   fade-in animation per new turn. A subtle "Pip is thinking..." /
   "Hazel is thinking..." indicator shows while waiting on the next
   turn.
3. **Verdict screen**: after turn 6, a "Who won?" prompt appears — two
   large tappable cards (Pip / Hazel). Picking one triggers a small
   celebratory animation (confetti/sparkle burst) around the winner,
   and increments that character's tally.
4. **Win tally**: persisted in `localStorage` (e.g.
   `{ pip: number, hazel: number }`), shown subtly in the header
   throughout ("Pip 3 — Hazel 2"), so replaying feels like an ongoing
   rivalry. A "New debate" action resets to the landing screen without
   clearing the tally.

## Error handling

- Missing/invalid API key at startup or first call: backend returns a
  clear error; frontend shows a cozy in-world error state (e.g. "Oops
  — Pip and Hazel can't find their voices right now") instead of a
  raw error or crash.
- Empty topic: Start button stays disabled; no request is sent.
- Mid-debate API failure (a turn fails to generate): show an error
  bubble in place of that turn with a "Try again" action that retries
  just that turn; turns already generated remain visible.

## Testing / verification

Given the small UI surface and dependence on a live LLM API and
browser rendering, this will be verified manually: run both dev
servers, exercise the full flow in-browser (enter topic → watch all 6
turns stream in → pick a winner → confirm celebration + tally update
+ persistence across a page reload → start a new debate), rather than
an automated test suite.

## Open items

None — scope is fixed for v1 as described above.
