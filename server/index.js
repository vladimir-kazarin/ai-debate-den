import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { createDebateRunner } from './debate.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, '..', 'dist');

const app = express();
app.set('trust proxy', 1); // behind Fly.io's proxy — read the real client IP for rate limiting
app.use(express.json());

const PORT = process.env.PORT || 3001;
const API_KEY = process.env.ANTHROPIC_API_KEY;

const debateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 5, // 5 debate-starts per IP per hour — each debate is up to 6 paid API calls
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "That's a lot of debating! Pip and Hazel need a breather — try again in a bit." },
});

app.get('/api/debate', debateLimiter, async (req, res) => {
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

// Serve the built frontend (npm run build → dist/) when present — used in production/Docker.
// In local dev the Vite dev server (npm run dev) serves the frontend instead, so dist/ won't exist.
app.use(express.static(DIST_DIR));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(DIST_DIR, 'index.html'), (err) => {
    if (err) next();
  });
});

app.listen(PORT, () => {
  console.log(`Debate server listening on http://localhost:${PORT}`);
});
