import express from 'express';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { randomUUID } from 'crypto';
import path from 'path';

const app = express();
const PORT = process.env.PORT ?? 3000;
const SCORES_FILE = process.env.SCORES_FILE ?? '/data/scores.json';
const DIST_DIR = path.join(import.meta.dirname, '../dist');

app.use(express.json());

app.get('/api/user', (req, res) => {
  res.json({
    username: req.headers['remote-user'] ?? 'Guest',
    displayName: req.headers['remote-name'] ?? req.headers['remote-user'] ?? 'Guest',
  });
});

app.get('/api/scores', (_req, res) => {
  res.json(loadScores());
});

app.post('/api/scores', (req, res) => {
  const username = req.headers['remote-user'] ?? 'Guest';
  const { difficulty, codeLength, maxGuesses, won, attempts, durationSeconds } = req.body;

  if (!difficulty || typeof codeLength !== 'number' || typeof won !== 'boolean' ||
      typeof attempts !== 'number' || typeof durationSeconds !== 'number') {
    return res.status(400).json({ error: 'Invalid score data' });
  }
  if (codeLength < 3 || codeLength > 8) {
    return res.status(400).json({ error: 'Invalid code length' });
  }

  const entry = {
    id: randomUUID(),
    username,
    difficulty,
    codeLength,
    maxGuesses,
    won,
    attempts,
    durationSeconds,
    date: new Date().toISOString(),
  };

  const scores = loadScores();
  scores.push(entry);
  saveScores(scores);
  res.status(201).json(entry);
});

app.use(express.static(DIST_DIR));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(DIST_DIR, 'index.html'));
});

function loadScores() {
  if (!existsSync(SCORES_FILE)) return [];
  try {
    return JSON.parse(readFileSync(SCORES_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

function saveScores(scores) {
  writeFileSync(SCORES_FILE, JSON.stringify(scores, null, 2));
}

app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
