import express from 'express';
import dotenv from 'dotenv';
import { createDebateRunner } from './debate.js';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3001;
const API_KEY = process.env.ANTHROPIC_API_KEY;

app.get('/api/debate', async (req, res) => {
  const topic = (req.query.topic || '').toString().trim();

  if (!topic) {
    res.status(400).json({ error: 'Topic is required.' });
    return;
  }

  if (!API_KEY) {
    res.status(500).json({ error: 'Server is missing ANTHROPIC_API_KEY.' });
    return;
  }

  let resumeTranscript = [];
  if (typeof req.query.transcript === 'string' && req.query.transcript) {
    try {
      resumeTranscript = JSON.parse(req.query.transcript);
    } catch {
      res.status(400).json({ error: 'Invalid transcript.' });
      return;
    }
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  let aborted = false;
  req.on('close', () => { aborted = true; });

  const { runDebate } = createDebateRunner(API_KEY);

  try {
    for await (const turn of runDebate(topic, resumeTranscript)) {
      if (aborted) break;
      res.write(`event: turn\ndata: ${JSON.stringify(turn)}\n\n`);
    }
    res.write(`event: done\ndata: {}\n\n`);
  } catch (err) {
    console.error('Debate generation error:', err);
    res.write(`event: debate-error\ndata: ${JSON.stringify({ error: 'Pip and Hazel are having trouble finding their words right now.' })}\n\n`);
  } finally {
    res.end();
  }
});

app.listen(PORT, () => {
  console.log(`Debate server listening on http://localhost:${PORT}`);
});
