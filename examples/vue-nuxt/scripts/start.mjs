import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const entryFile = path.resolve(__dirname, '../.output/server/index.mjs');

if (!fs.existsSync(entryFile)) {
  console.error(
    `Missing Nuxt build output at ${entryFile}. Run "npm run build" in examples/vue-nuxt first.`
  );
  process.exit(1);
}

process.env.HOST ??= '127.0.0.1';
process.env.PORT ??= '3102';
process.env.NITRO_HOST ??= process.env.HOST;
process.env.NITRO_PORT ??= process.env.PORT;

await import(pathToFileURL(entryFile).href);
