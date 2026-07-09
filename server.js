import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { seedDatabase } from './server/db/database.js';
import apiRouter from './server/routes/api.js';

async function startServer() {
  // Pre-seed the JSON database on server boot
  seedDatabase();

  const app = express();
  const initialPort = Number(process.env.PORT || 3000);

  // Essential Parsers
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // API Route Registration
  app.use('/api', apiRouter);

  // Health Probe
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Development vs Production Asset Pipeline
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

  const listenOnPort = (port) => new Promise((resolve, reject) => {
    const server = app.listen(port, () => {
      console.log(`[LMS SERVER] Live and listening on http://localhost:${port}`);
      resolve(server);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.warn(`[LMS SERVER] Port ${port} is already in use. Trying ${port + 1}...`);
        server.close(() => resolve(listenOnPort(port + 1)));
      } else {
        reject(err);
      }
    });
  });

  await listenOnPort(initialPort);
}

startServer().catch((err) => {
  console.error('[LMS SERVER] Bootstrap Crash:', err);
});
