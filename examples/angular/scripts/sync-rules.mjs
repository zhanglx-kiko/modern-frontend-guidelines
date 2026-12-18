import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const exampleRoot = path.resolve(__dirname, '..');
const sourceIndex = path.resolve(exampleRoot, '../../generated/explorer/index.json');
const targetIndex = path.resolve(exampleRoot, 'public/rules-index.json');

fs.mkdirSync(path.dirname(targetIndex), { recursive: true });
fs.copyFileSync(sourceIndex, targetIndex);
