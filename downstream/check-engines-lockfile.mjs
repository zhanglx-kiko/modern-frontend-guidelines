#!/usr/bin/env node
// FE-ENG-001 切片检查：对一个工程根目录查三件能机械判定的事——
// 1) package.json 声明了 engines.node，且不是无上限的 >= 范围；
// 2) 同目录恰好一份锁文件（package-lock.json / pnpm-lock.yaml / yarn.lock / bun.lock / bun.lockb）；
// 3) package.json scripts 里没有 --force / --legacy-peer-deps。
// 查不了的：版本范围与工具链 engines 的真实交集、CI 是否用干净安装命令、
// .gitignore 是否忽略锁文件——那些仍靠人工，见 README。
// 用法：node check-engines-lockfile.mjs <工程根目录>，违规退出码 1。
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) {
  console.error('usage: node check-engines-lockfile.mjs <project-root>');
  process.exit(2);
}
const problems = [];
const pkgPath = path.join(dir, 'package.json');
if (!existsSync(pkgPath)) problems.push(`${dir}: 缺 package.json`);
const pkg = problems.length ? {} : JSON.parse(readFileSync(pkgPath, 'utf8'));

const nodeRange = pkg.engines?.node;
if (!nodeRange) problems.push('engines.node 未声明');
else if (/^\s*>=/.test(nodeRange) && !nodeRange.includes('<') && !nodeRange.includes('||'))
  problems.push(`engines.node="${nodeRange}" 是无主版本上限的宽泛范围`);

const lockfiles = [
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'bun.lock',
  'bun.lockb'
].filter((f) => existsSync(path.join(dir, f)));
if (lockfiles.length !== 1)
  problems.push(
    `锁文件应恰好一份，实际 ${lockfiles.length} 份${lockfiles.length ? '：' + lockfiles.join(', ') : ''}`
  );

for (const [name, cmd] of Object.entries(pkg.scripts ?? {}))
  if (/--force\b|--legacy-peer-deps\b/.test(cmd))
    problems.push(`scripts.${name} 含 --force/--legacy-peer-deps：${cmd}`);

if (problems.length) {
  for (const p of problems) console.error(`FE-ENG-001: ${p}`);
  process.exit(1);
}
console.log(`FE-ENG-001 ok: engines.node="${nodeRange}", lockfile=${lockfiles[0]}`);
