import { getTally, incrementTally } from './tally.js';

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

const PERSONAS_DISPLAY = {
  pip: { name: 'Pip the Fox', emoji: '🦊', color: '#e8834a' },
  hazel: { name: 'Hazel the Owl', emoji: '🦉', color: '#5b4b8a' },
};

const TOTAL_TURNS = 6;

const state = {
  screen: 'landing', // 'landing' | 'debate' | 'verdict'
  topic: '',
  transcript: [], // successful turns so far
  turnError: null, // { message } when the in-flight turn failed
  isStreaming: false,
  winner: null,
};

const app = document.getElementById('app');
let eventSource = null;

function tallyLine() {
  const tally = getTally();
  return `Pip ${tally.pip} — Hazel ${tally.hazel}`;
}

function renderLanding() {
  app.innerHTML = `
    <h1>Pip &amp; Hazel's Debate Den</h1>
    <div class="tally">${tallyLine()}</div>
    <div class="matchup">
      <div class="character-card pip">
        <div class="avatar">${PERSONAS_DISPLAY.pip.emoji}</div>
        <div class="name">${PERSONAS_DISPLAY.pip.name}</div>
      </div>
      <div class="vs">vs</div>
      <div class="character-card hazel">
        <div class="avatar">${PERSONAS_DISPLAY.hazel.emoji}</div>
        <div class="name">${PERSONAS_DISPLAY.hazel.name}</div>
      </div>
    </div>
    <form class="topic-form" id="topic-form">
      <input
        class="topic-input"
        id="topic-input"
        type="text"
        placeholder="What should they debate? e.g. Pineapple on pizza"
        autocomplete="off"
      />
      <button class="start-button" id="start-button" type="submit" disabled>
        Start the debate!
      </button>
    </form>
  `;

  const input = document.getElementById('topic-input');
  const button = document.getElementById('start-button');
  const form = document.getElementById('topic-form');

  input.addEventListener('input', () => {
    button.disabled = input.value.trim().length === 0;
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const topic = input.value.trim();
    if (!topic) return;
    startDebate(topic);
  });
}

function renderTurnBubble(turn) {
  return `
        <div class="turn-bubble ${turn.speaker}">
          <div class="speaker">${esc(turn.emoji)} ${esc(turn.name)} · ${esc(turn.round)}</div>
          <div class="text">${esc(turn.text)}</div>
        </div>
      `;
}

function renderDebate() {
  const turnsHtml = state.transcript.map(renderTurnBubble).join('');

  const nextSpeakerId = state.transcript.length < TOTAL_TURNS
    ? (state.transcript.length % 2 === 0 ? 'pip' : 'hazel')
    : null;

  const thinkingHtml =
    state.isStreaming && nextSpeakerId
      ? `<div class="thinking">${PERSONAS_DISPLAY[nextSpeakerId].emoji} ${PERSONAS_DISPLAY[nextSpeakerId].name} is thinking…</div>`
      : '';

  const errorHtml = state.turnError
    ? `
      <div class="error-bubble">
        <div>Oops — ${esc(state.turnError.message)}</div>
        <button class="retry-button" id="retry-button">Try again</button>
      </div>
    `
    : '';

  app.innerHTML = `
    <h1>${esc(state.topic)}</h1>
    <div class="tally">${tallyLine()}</div>
    <div class="turns">${turnsHtml}${thinkingHtml}${errorHtml}</div>
  `;

  const retryButton = document.getElementById('retry-button');
  if (retryButton) {
    retryButton.addEventListener('click', () => {
      state.turnError = null;
      connectDebateStream();
    });
  }

  const bubbles = app.querySelectorAll('.turn-bubble');
  if (bubbles.length > 0) {
    bubbles[bubbles.length - 1].scrollIntoView({ behavior: 'smooth', block: 'end' });
  }
}

function renderVerdict() {
  app.innerHTML = `
    <h1>${esc(state.topic)}</h1>
    <div class="turns">
      ${state.transcript.map(renderTurnBubble).join('')}
    </div>
    <div class="verdict">
      <h2>Who won the debate?</h2>
      <div class="verdict-choices">
        <button class="pick-button" id="pick-pip" style="background:${PERSONAS_DISPLAY.pip.color}">
          ${PERSONAS_DISPLAY.pip.emoji} ${PERSONAS_DISPLAY.pip.name}
        </button>
        <button class="pick-button" id="pick-hazel" style="background:${PERSONAS_DISPLAY.hazel.color}">
          ${PERSONAS_DISPLAY.hazel.emoji} ${PERSONAS_DISPLAY.hazel.name}
        </button>
      </div>
      <div class="tally" id="tally-line">${tallyLine()}</div>
      ${
        state.winner
          ? `<button class="new-debate-button" id="new-debate-button">New debate</button>`
          : ''
      }
    </div>
  `;

  if (!state.winner) {
    document.getElementById('pick-pip').addEventListener('click', () => pickWinner('pip'));
    document.getElementById('pick-hazel').addEventListener('click', () => pickWinner('hazel'));
  } else {
    document.getElementById('new-debate-button').addEventListener('click', resetToLanding);
    launchConfetti(state.winner);
  }
}

function pickWinner(winnerId) {
  state.winner = winnerId;
  incrementTally(winnerId);
  render();
}

function launchConfetti(winnerId) {
  const color = PERSONAS_DISPLAY[winnerId].color;
  for (let i = 0; i < 24; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = color;
    piece.style.animationDelay = `${Math.random() * 0.4}s`;
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 2200);
  }
}

function resetToLanding() {
  state.screen = 'landing';
  state.topic = '';
  state.transcript = [];
  state.turnError = null;
  state.isStreaming = false;
  state.winner = null;
  render();
}

function startDebate(topic) {
  state.screen = 'debate';
  state.topic = topic;
  state.transcript = [];
  state.turnError = null;
  state.winner = null;
  render();
  connectDebateStream();
}

function connectDebateStream() {
  if (eventSource) {
    eventSource.close();
  }

  state.isStreaming = true;
  state.turnError = null;
  render();

  const params = new URLSearchParams({ topic: state.topic });
  if (state.transcript.length > 0) {
    params.set('transcript', JSON.stringify(state.transcript));
  }

  eventSource = new EventSource(`/api/debate?${params.toString()}`);

  eventSource.addEventListener('turn', (e) => {
    const turn = JSON.parse(e.data);
    state.transcript.push(turn);
    render();
  });

  eventSource.addEventListener('done', () => {
    state.isStreaming = false;
    eventSource.close();
    eventSource = null;
    state.screen = 'verdict';
    render();
  });

  eventSource.addEventListener('debate-error', (e) => {
    const { error } = JSON.parse(e.data);
    state.isStreaming = false;
    state.turnError = { message: error || 'something went wrong generating that turn.' };
    eventSource.close();
    eventSource = null;
    render();
  });

  eventSource.addEventListener('error', () => {
    if (!state.turnError) {
      state.isStreaming = false;
      state.turnError = { message: 'lost connection to the debate den.' };
      render();
    }
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
  });
}

function render() {
  if (state.screen === 'landing') {
    renderLanding();
  } else if (state.screen === 'debate') {
    renderDebate();
  } else if (state.screen === 'verdict') {
    renderVerdict();
  }
}

render();
