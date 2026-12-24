import { defineConfig, loadEnv } from 'vite';

// Lokalnie uruchamia tę samą funkcję, która na Vercelu działa pod /api/contact.
const api = (mode) => ({
  name: 'local-api',
  configureServer(server) {
    const env = loadEnv(mode, process.cwd(), 'EMAIL_');
    Object.assign(process.env, env);
    server.middlewares.use('/api/contact', async (req, res) => {
      let raw = '';
      for await (const chunk of req) if ((raw += chunk).length > 20_000) break;
      try { req.body = JSON.parse(raw); } catch { req.body = null; }
      (await import('./api/contact.js')).default(req, res);
    });
  },
});
export default defineConfig(({ mode }) => ({ plugins: [api(mode)], build: { chunkSizeWarningLimit: 900 } }));
