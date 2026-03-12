const pool = require('../db/pool');

const queues = {}; // { "easy_100": { userId, socketId, timestamp } }

function hashKey(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

async function createMatch(client, p1Id, p2Id, difficulty, entryCoins) {
  const { rows: problems } = await client.query(
    `SELECT id FROM problems WHERE difficulty=$1
     AND id NOT IN (
       SELECT DISTINCT s.problem_id FROM submissions s
       JOIN matches m ON s.match_id=m.id
       WHERE s.user_id=$2
       AND s.submitted_at > NOW() - INTERVAL '24 hours'
     ) ORDER BY RANDOM() LIMIT 1`,
    [difficulty, p1Id]
  );
  const { rows: fallback } = problems.length === 0
    ? await client.query(
        'SELECT id FROM problems WHERE difficulty=$1 ORDER BY RANDOM() LIMIT 1',
        [difficulty]
      )
    : { rows: [] };
  const problemId = (problems[0] || fallback[0]).id;

  const { rows: cnt } = await client.query('SELECT COUNT(*) FROM matches');
  const matchId = `M${String(parseInt(cnt[0].count)+1).padStart(3,'0')}`;

  await client.query(
    `INSERT INTO matches
     (id,player1_id,player2_id,problem_id,difficulty,entry_coins,status,start_time)
     VALUES ($1,$2,$3,$4,$5,$6,'active',NOW())`,
    [matchId, p1Id, p2Id, problemId, difficulty, entryCoins]
  );
  return matchId;
}

async function joinQueue(userId, difficulty, entryCoins, socketId) {
  const queueKey = `${difficulty}_${entryCoins}`;
  const lockId   = hashKey(queueKey);
  const client   = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock($1)', [lockId]);

    const existing = queues[queueKey];
    if (existing && existing.userId !== userId) {
      delete queues[queueKey];
      const matchId = await createMatch(
        client, existing.userId, userId, difficulty, entryCoins
      );
      await client.query('COMMIT');
      return { status: 'matched', matchId, opponentSocketId: existing.socketId };
    }

    queues[queueKey] = { userId, socketId, timestamp: Date.now() };
    await client.query('COMMIT');
    return { status: 'waiting' };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

function leaveQueue(userId) {
  for (const key in queues) {
    if (queues[key].userId === userId) {
      const entry = queues[key];
      delete queues[key];
      return entry;
    }
  }
  return null;
}

module.exports = { joinQueue, leaveQueue, queues };
