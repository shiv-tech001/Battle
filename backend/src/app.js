const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const authMiddleware = require('./middleware/auth.middleware');
const authController = require('./controllers/auth.controller');
const matchController = require('./controllers/match.controller');
const submissionController = require('./controllers/submission.controller');
const pool = require('./db/pool');

const app = express();
app.use(cors());
app.use(express.json());

const loginLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: { error: 'Too many login attempts' } });
const registerLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 3, message: { error: 'Too many registration attempts' } });

// Auth
app.post('/api/auth/register', registerLimit, authController.register);
app.post('/api/auth/login', loginLimit, authController.login);
app.get('/api/auth/me', authMiddleware, authController.me);

// User
app.get('/api/user/dashboard', authMiddleware, async (req, res) => {
  const { rows: stats } = await pool.query('SELECT rating, coins, total_matches, wins, losses FROM users WHERE id=$1', [req.user.id]);
  const { rows: matches } = await pool.query(
    `SELECT m.*, p.title, u1.name as p1_name, u2.name as p2_name
     FROM matches m
     JOIN problems p ON m.problem_id = p.id
     JOIN users u1 ON m.player1_id = u1.id
     JOIN users u2 ON m.player2_id = u2.id
     WHERE player1_id=$1 OR player2_id=$1
     ORDER BY created_at DESC LIMIT 5`,
    [req.user.id]
  );
  res.json({ stats: stats[0], recentMatches: matches });
});

// Match
app.post('/api/match/find', authMiddleware, matchController.findMatch);
app.post('/api/match/cancel', authMiddleware, matchController.cancelMatch);
app.get('/api/match/:matchId', authMiddleware, matchController.getMatch);

// Submission
app.post('/api/submit/run', authMiddleware, submissionController.runCode);
app.post('/api/submit/final', authMiddleware, submissionController.submitFinal);

// Leaderboard
app.get('/api/leaderboard/rating', async (req, res) => {
  const { rows } = await pool.query('SELECT id, name, rating FROM users ORDER BY rating DESC LIMIT 50');
  res.json(rows);
});

app.get('/api/leaderboard/coins', async (req, res) => {
  const { rows } = await pool.query('SELECT id, name, coins FROM users ORDER BY coins DESC LIMIT 50');
  res.json(rows);
});

module.exports = app;
