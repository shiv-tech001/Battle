const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const pool = require('./db/pool');
const matchSocket = require('./socket/matchSocket');

const express = require('express');
const path = require('path');
const { createServer: createViteServer } = require('vite');

async function startServer() {
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL || '*' }
  });

  app.set('io', io);

  io.on('connection', (socket) => {
    matchSocket(io, socket);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  async function recoverOrphanedQueue() {
    try {
      const { rows } = await pool.query(`
        SELECT ql.user_id, ql.entry_coins
        FROM queue_log ql
        LEFT JOIN matches m ON
          (m.player1_id=ql.user_id OR m.player2_id=ql.user_id)
          AND m.created_at > ql.joined_at
        WHERE ql.status='waiting'
          AND m.id IS NULL
          AND ql.joined_at < NOW() - INTERVAL '2 minutes'
      `);
      for (const row of rows) {
        await pool.query(
          `UPDATE users SET coins=coins+$1 WHERE id=$2`,
          [row.entry_coins, row.user_id]
        );
        await pool.query(
          `UPDATE queue_log SET status='refunded' WHERE user_id=$1 AND status='waiting'`,
          [row.user_id]
        );
        console.log(`[RECOVERY] Refunded ${row.entry_coins} coins to user ${row.user_id}`);
      }
    } catch(err) {
      console.error('[RECOVERY] Failed:', err.message);
    }
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', async () => {
    await recoverOrphanedQueue();
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
