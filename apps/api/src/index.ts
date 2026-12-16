import fs from 'node:fs';
import path from 'node:path';

// Load .env if present (Node 20.12+ / 22+ / 26 built-in)
for (const envPath of [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
]) {
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
  }
}

const { createApp } = await import('./app.js');

const PORT = Number(process.env.PORT ?? 4000);
const app = createApp({ persistToDisk: true });

app.listen(PORT, () => {
  const geminiEnabled = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
  const openAiEnabled = Boolean(process.env.OPENAI_API_KEY);
  const aiMode = geminiEnabled
    ? `gemini:${process.env.GEMINI_MODEL || 'gemini-4-hydrogen'}`
    : openAiEnabled
      ? 'openai'
      : 'rules-fallback';
  console.log(`MindWell API v1.2 listening on http://localhost:${PORT} (AI mode: ${aiMode})`);
});
