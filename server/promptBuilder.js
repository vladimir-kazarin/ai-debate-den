export function buildTurnMessages(persona, topic, transcript, roundLabel) {
  const system = persona.systemPrompt(topic);

  const transcriptText =
    transcript.length === 0
      ? '(You are speaking first. This is the very start of the debate.)'
      : transcript.map((t) => `${t.name}: ${t.text}`).join('\n\n');

  const userContent = `Debate topic: "${topic}"\nThis is your ${roundLabel} statement.\n\nTranscript so far:\n${transcriptText}\n\nGive your ${roundLabel} statement now, in character, 2-4 sentences.`;

  return {
    system,
    messages: [{ role: 'user', content: userContent }],
  };
}
