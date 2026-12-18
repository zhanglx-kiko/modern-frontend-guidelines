import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const entryFile = path.resolve(__dirname, '../build/index.js');

if (!fs.existsSync(entryFile)) {
  console.error(
    `Missing SvelteKit adapter-node build at ${entryFile}. Run "npm run build" in examples/svelte-kit first.`
  );
  process.exit(1);
}

process.env.HOST ??= '127.0.0.1';
process.env.PORT ??= '3104';
process.env.ORIGIN ??= `http://${process.env.HOST}:${process.env.PORT}`;

await import(pathToFileURL(entryFile).href);
