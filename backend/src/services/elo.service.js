function getK(totalMatches) {
  if (totalMatches < 10) return 24;  // placement
  if (totalMatches < 30) return 16;  // developing
  return 12;                          // established
}

function calculateElo(myRating, oppRating, won, totalMatches) {
  const K        = getK(totalMatches);
  const expected = 1 / (1 + Math.pow(10, (oppRating - myRating) / 400));
  const actual   = won ? 1 : 0;
  const newRating = Math.round(myRating + K * (actual - expected));
  return Math.max(100, newRating); // floor at 100
}

async function updateCoinsAndRatings(client, match, winnerId) {
  const loserId = match.player1_id === winnerId
    ? match.player2_id : match.player1_id;

  // Winner gets 90% of prize pool
  const prize = Math.floor(match.entry_coins * 2 * 0.9);
  await client.query(
    'UPDATE users SET coins=coins+$1 WHERE id=$2',
    [prize, winnerId]
  );

  // Update ratings for both players
  const { rows: players } = await client.query(
    'SELECT id, rating, total_matches, wins, losses FROM users WHERE id=ANY($1)',
    [[winnerId, loserId]]
  );
  const winner = players.find(p => p.id === winnerId);
  const loser  = players.find(p => p.id === loserId);

  const newWinnerRating = calculateElo(
    winner.rating, loser.rating, true,  winner.total_matches);
  const newLoserRating  = calculateElo(
    loser.rating,  winner.rating, false, loser.total_matches);

  await client.query(
    `UPDATE users SET rating=$1, wins=wins+1, total_matches=total_matches+1
     WHERE id=$2`,
    [newWinnerRating, winnerId]
  );
  await client.query(
    `UPDATE users SET rating=$1, losses=losses+1, total_matches=total_matches+1
     WHERE id=$2`,
    [newLoserRating, loserId]
  );
}

module.exports = { calculateElo, updateCoinsAndRatings };
