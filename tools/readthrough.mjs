// Writes everything a player can read in a reading to one text file, to be read through:
//   node tools/readthrough.mjs [out-file]     (default: tools/readthrough.txt, gitignored)
// The text is made by tools/readthrough.ts, loaded through Vite so it sees the app's modules.
import { writeFileSync } from 'node:fs';
import process from 'node:process';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const out = resolve(process.argv[2] ?? 'tools/readthrough.txt');
const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});
try {
  const { readthrough } = await server.ssrLoadModule('/tools/readthrough.ts');
  const text = readthrough();
  writeFileSync(out, text);
  console.log(`${out}: ${text.split('\n').length} lines`);
} finally {
  await server.close();
}
