const pool = require('../db/pool');
const { activeTimers, stopTimer, freezeTimer } = require('./timerSocket');

module.exports = (io, socket) => {
  socket.on('join_match', async ({ matchId, userId }) => {
    socket.join(matchId);
    socket.matchId = matchId;
    socket.userId  = userId;

    const { rows } = await pool.query('SELECT * FROM matches WHERE id=$1', [matchId]);
    const match = rows[0];
    if (!match) return socket.emit('error', { message: 'Match not found' });
    if (match.player1_id !== userId && match.player2_id !== userId)
      return socket.emit('error', { message: 'Unauthorized' });

    socket.emit('match_state_sync', {
      status:           match.status,
      remainingSeconds: activeTimers[matchId]?.remaining || 0,
      player1Warnings:  match.player1_warnings,
      player2Warnings:  match.player2_warnings,
      player1Submitted: match.player1_submitted,
      player2Submitted: match.player2_submitted,
    });

    socket.to(matchId).emit('opponent_status', { status: 'online' });
  });

  socket.on('warning', async ({ matchId, userId, warningType, warningNumber }) => {
    await pool.query(
      `INSERT INTO warnings (match_id,user_id,warning_type,warning_number)
       VALUES ($1,$2,$3,$4)`,
      [matchId, userId, warningType, warningNumber]
    );

    const { rows } = await pool.query('SELECT player1_id FROM matches WHERE id=$1', [matchId]);
    const isPlayer1 = rows[0].player1_id === userId;
    const col = isPlayer1 ? 'player1_warnings' : 'player2_warnings';
    await pool.query(`UPDATE matches SET ${col}=$1 WHERE id=$2`, [warningNumber, matchId]);

    if (warningNumber === 2) freezeTimer(io, matchId, 30);
    if (warningNumber >= 3) {
      // handleDisqualification
      stopTimer(matchId);
      io.to(matchId).emit('match_result', { type: 'disqualification', loserId: userId });
    }
  });

  socket.on('opponent_status', ({ matchId, status }) => {
    socket.to(matchId).emit('opponent_status', { status });
  });

  socket.on('disconnect', () => {
    if (socket.matchId) {
      socket.to(socket.matchId).emit('opponent_status', { status: 'offline' });
    }
  });
};
