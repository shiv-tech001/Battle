const pool = require('../db/pool');
const judge0 = require('../services/judge0.service');
const elo = require('../services/elo.service');
const { stopTimer } = require('../socket/timerSocket');

async function getHiddenTestCases(problemId) {
  const { rows } = await pool.query('SELECT hidden_test_cases FROM problems WHERE id=$1', [problemId]);
  return rows[0]?.hidden_test_cases || [];
}

async function saveSubmission(client, matchId, userId, problemId, code, language, result, results) {
  const passed = results.filter(r => r.passed).length;
  const total = results.length;
  await client.query(
    `INSERT INTO submissions (match_id, user_id, problem_id, code, language, result, test_cases_passed, total_test_cases)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [matchId, userId, problemId, code, language, result, passed, total]
  );
}

exports.runCode = async (req, res) => {
  const { code, languageId, stdin } = req.body;
  try {
    const token = await judge0.submitCode(code, languageId, stdin);
    const result = await judge0.getResult(token);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.submitFinal = async (req, res) => {
  const { matchId, code, languageId, languageName } = req.body;
  const userId = req.user.id;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: matchRows } = await client.query(
      `UPDATE matches
       SET winner_id=$1, status='completed', end_time=NOW()
       WHERE id=$2 AND winner_id IS NULL AND status='active'
       RETURNING *`,
      [userId, matchId]
    );

    if (!matchRows[0]) {
      await client.query('ROLLBACK');
      return res.json({ result: 'too_late', message: 'Opponent already solved it first' });
    }

    const match = matchRows[0];
    const testCases = await getHiddenTestCases(match.problem_id);
    const results = await judge0.runAllTestCases(code, languageId, testCases);
    const allPassed = results.every(r => r.passed);

    if (!allPassed) {
      await client.query('ROLLBACK');
      await saveSubmission(pool, matchId, userId, match.problem_id, code, languageName, 'wrong_answer', results);
      return res.json({ result: 'wrong_answer', testResults: results });
    }

    await elo.updateCoinsAndRatings(client, match, userId);
    await saveSubmission(client, matchId, userId, match.problem_id, code, languageName, 'accepted', results);
    await client.query('COMMIT');

    stopTimer(matchId);
    const io = req.app.get('io');
    io.to(matchId).emit('match_result', {
      type: 'win',
      winnerId: userId,
      results
    });

    res.json({ result: 'accepted' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};
