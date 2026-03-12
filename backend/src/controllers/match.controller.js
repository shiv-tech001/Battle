const pool = require('../db/pool');
const matchmaking = require('../services/matchmaking.service');
const { startMatchTimer } = require('../socket/timerSocket');

exports.findMatch = async (req, res) => {
  const userId = req.user.id;
  const { difficulty, entryCoins, socketId } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: active } = await client.query(
      `SELECT id FROM matches
       WHERE (player1_id=$1 OR player2_id=$1)
       AND status IN ('waiting','active')`,
      [userId]
    );
    if (active.length > 0) {
      await client.query('ROLLBACK');
      return res.json({ status:'already_in_match', matchId: active[0].id });
    }

    const inQueue = Object.values(matchmaking.queues).some(q => q.userId === userId);
    if (inQueue) {
      await client.query('ROLLBACK');
      return res.json({ status: 'waiting' });
    }

    const { rows: updated } = await client.query(
      `UPDATE users SET coins = coins - $1
       WHERE id=$2 AND coins >= $1
       RETURNING coins`,
      [entryCoins, userId]
    );
    if (updated.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Insufficient coins' });
    }

    await client.query(
      `INSERT INTO queue_log (user_id, difficulty, entry_coins, status)
       VALUES ($1,$2,$3,'waiting')`,
      [userId, difficulty, entryCoins]
    );

    await client.query('COMMIT');

    const result = await matchmaking.joinQueue(userId, difficulty, entryCoins, socketId);
    if (result.status === 'matched') {
      const io = req.app.get('io');
      startMatchTimer(io, result.matchId);
      io.to(socketId).emit('match_found', { matchId: result.matchId });
      io.to(result.opponentSocketId).emit('match_found', { matchId: result.matchId });
    }

    res.json(result);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

exports.cancelMatch = async (req, res) => {
  const userId = req.user.id;
  const entry = matchmaking.leaveQueue(userId);
  if (entry) {
    await pool.query('UPDATE users SET coins = coins + $1 WHERE id=$2', [entry.entryCoins, userId]);
    await pool.query("UPDATE queue_log SET status='cancelled' WHERE user_id=$1 AND status='waiting'", [userId]);
    return res.json({ status: 'cancelled' });
  }
  res.status(400).json({ error: 'Not in queue' });
};

exports.getMatch = async (req, res) => {
  const { rows } = await pool.query(
    `SELECT m.*, p.title, p.description, p.difficulty as prob_diff, p.topic,
            p.input_format, p.output_format, p.constraints, p.sample_input, p.sample_output
     FROM matches m
     JOIN problems p ON m.problem_id = p.id
     WHERE m.id=$1`,
    [req.params.matchId]
  );
  const match = rows[0];
  if (!match) return res.status(404).json({ error: 'Match not found' });
  if (match.player1_id !== req.user.id && match.player2_id !== req.user.id)
    return res.status(403).json({ error: 'Unauthorized' });
  res.json(match);
};
