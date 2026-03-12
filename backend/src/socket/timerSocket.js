const activeTimers = {};

function startMatchTimer(io, matchId, durationSeconds = 600) {
  let remaining = durationSeconds;
  const interval = setInterval(async () => {
    remaining--;
    activeTimers[matchId] = { ...activeTimers[matchId], remaining };
    io.to(matchId).emit('timer_update', { remaining });
    if (remaining <= 0) {
      clearInterval(interval);
      delete activeTimers[matchId];
      io.to(matchId).emit('match_result', {
        type: 'draw', reason: 'time_up'
      });
      // handleDraw logic would go here or be called from match controller
    }
  }, 1000);
  activeTimers[matchId] = { remaining, interval };
}

function freezeTimer(io, matchId, seconds) {
  const t = activeTimers[matchId];
  if (!t) return;
  clearInterval(t.interval);
  setTimeout(() => startMatchTimer(io, matchId, t.remaining), seconds * 1000);
}

function stopTimer(matchId) {
  const t = activeTimers[matchId];
  if (t) { clearInterval(t.interval); delete activeTimers[matchId]; }
}

module.exports = { activeTimers, startMatchTimer, freezeTimer, stopTimer };
