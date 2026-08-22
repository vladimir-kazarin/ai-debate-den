const PERSONAS_DISPLAY = {
  pip: { name: 'Pip the Fox', emoji: '🦊', color: '#e8834a' },
  hazel: { name: 'Hazel the Owl', emoji: '🦉', color: '#5b4b8a' },
};

const state = {
  screen: 'landing', // 'landing' | 'debate' | 'verdict'
  topic: '',
};

const app = document.getElementById('app');

function renderLanding() {
  app.innerHTML = `
    <h1>Pip &amp; Hazel's Debate Den</h1>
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
    state.topic = topic;
    console.log('Debate would start for topic:', topic);
  });
}

function render() {
  if (state.screen === 'landing') {
    renderLanding();
  }
}

render();
