// Entry point for ATLAS Express REST API
// Production starts with plain "node server/index.js"
import { register } from 'node:module';

// Register ESM alias resolver hook synchronously before application modules are loaded
register('./moduleHook.js', import.meta.url);

const { startServer } = await import('./server.js');

startServer().catch((err) => {
  console.error('FATAL Server Startup Error:', err);
  process.exit(1);
});
