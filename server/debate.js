import Anthropic from '@anthropic-ai/sdk';
import { PERSONAS, TURN_ORDER } from './personas.js';
import { buildTurnMessages } from './promptBuilder.js';

const MODEL = 'claude-sonnet-5';

export function createDebateRunner(apiKey) {
  const client = new Anthropic({ apiKey });

  async function generateTurn(personaId, topic, transcript, roundLabel) {
    const persona = PERSONAS[personaId];
    const { system, messages } = buildTurnMessages(persona, topic, transcript, roundLabel);

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 200,
      system,
      messages,
    });

    const text = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim();

    return {
      speaker: personaId,
      name: persona.name,
      emoji: persona.emoji,
      color: persona.color,
      round: roundLabel,
      text,
    };
  }

  async function* runDebate(topic, resumeTranscript = []) {
    const transcript = [...resumeTranscript];

    for (let i = transcript.length; i < TURN_ORDER.length; i++) {
      const { personaId, round } = TURN_ORDER[i];
      const turn = await generateTurn(personaId, topic, transcript, round);
      transcript.push(turn);
      yield turn;
    }
  }

  return { runDebate };
}
