import { connect } from './database.js';
import { createApp } from './app.js';

let client;
try {
  const db = await connect();
  client = db.client;
  const port = Number(process.env.PORT || 4000);
  const server = createApp(db.jobs).listen(port, '127.0.0.1', () => {
    console.log('Huntboard listening at http://127.0.0.1:' + port);
  });
  server.on('error', async (error) => {
    console.error('Could not start HTTP server:', error.code);
    await client.close();
    process.exitCode = 1;
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(() => client.close()));
  }
} catch (error) {
  await client?.close();
  console.error('Startup failed. Check MongoDB, MONGODB_URI and PORT.', error.name);
  process.exitCode = 1;
}
