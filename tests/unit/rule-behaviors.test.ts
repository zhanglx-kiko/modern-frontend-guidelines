import path from 'node:path';
import vm from 'node:vm';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { normalizeRuleCodeSafe } from '../../fixtures/lint/compliant/fe-js-001-safe-finally.js';
import {
  overwriteExceptionInFinally,
  overwriteReturnInFinally
} from '../../fixtures/lint/violations/fe-js-001-unsafe-finally.js';

const repoRoot = path.resolve(import.meta.dirname, '../..');

describe('FE-JS-001 runtime semantics vs ESLint 10.17.0 no-unsafe-finally boundaries (R7)', () => {
  it('demonstrates runtime completion semantics for finally return, direct throw, inner loop break, locally caught throw, and cleanup throw', () => {
    // 1. 直接 return 覆盖 try 返回值并吞掉 try 异常
    expect(overwriteReturnInFinally('fe-js-001')).toBe('STALE_FALLBACK');
    expect(overwriteReturnInFinally('')).toBe('STALE_FALLBACK');

    // 2. 直接 throw 覆盖 try 返回值
    expect(() => overwriteExceptionInFinally('fe-js-001')).toThrow(
      'Cleanup failure masked original outcome'
    );

    // 3. 合规 finally（含内部函数 return）保留原返回值与原异常
    const cleanups: string[] = [];
    expect(normalizeRuleCodeSafe('  fe-js-001  ', (note: string) => cleanups.push(note))).toBe(
      'FE-JS-001'
    );
    expect(cleanups).toEqual(['done:FE-JS-001']);

    const errorCleanups: string[] = [];
    expect(() => normalizeRuleCodeSafe('   ', (note: string) => errorCleanups.push(note))).toThrow(
      'Rule code must not be empty'
    );
    expect(errorCleanups).toEqual(['done:empty']);

    // 4. finally 内部循环正常消费的 break 不改变 finally normal 完成记录，保留 try 返回值
    const innerLoopBreak = (): string => {
      try {
        return 'ORIGINAL_RETURN';
      } finally {
        for (const item of [1, 2, 3]) {
          if (item === 2) break;
        }
      }
    };
    expect(innerLoopBreak()).toBe('ORIGINAL_RETURN');

    // 5. finally 内嵌 try/catch 局部捕获的 throw 在运行期同样保留 try 返回值
    // 使用 node:vm 执行该受控片段：不通过 eslint-disable 豁免测试源码，同时在下方用 ESLint 10.17.0 实测其保守告警行为
    const innerCaughtResult = vm.runInNewContext(
      `(() => {
        try {
          return 'ORIGINAL_RETURN';
        } finally {
          try {
            throw new Error('local cleanup issue');
          } catch {
            // 局部消化，未逃出 finally
          }
        }
      })()`
    ) as unknown;
    expect(innerCaughtResult).toBe('ORIGINAL_RETURN');

    // 6. 清理辅助函数在运行期抛错会逃出 finally 并覆盖原返回值
    const throwingHelper = (): void => {
      throw new Error('runtime cleanup crash');
    };
    const cleanupHelperThrows = (): string => {
      try {
        return 'ORIGINAL_RETURN';
      } finally {
        throwingHelper();
      }
    };
    expect(() => cleanupHelperThrows()).toThrow('runtime cleanup crash');
  });

  it('verifies exact ESLint 10.17.0 no-unsafe-finally diagnostics across boundary cases', async () => {
    const eslint = new ESLint({
      cwd: repoRoot,
      overrideConfigFile: path.join(repoRoot, 'eslint.config.mjs')
    });
    const virtualFile = path.join(repoRoot, 'fixtures/lint/compliant/fe-js-001-safe-finally.js');

    const lintCase = async (code: string): Promise<string[]> => {
      const results = await eslint.lintText(code, { filePath: virtualFile });
      return (results[0]?.messages ?? [])
        .filter((m) => m.ruleId === 'no-unsafe-finally')
        .map((m) => m.message);
    };

    // 直接 return 与直接 throw：均报错
    expect(
      await lintCase('export function a() { try { return 1; } finally { return 2; } }\n')
    ).toHaveLength(1);
    expect(
      await lintCase(
        'export function b() { try { return 1; } finally { throw new Error("x"); } }\n'
      )
    ).toHaveLength(1);

    // 嵌套函数 return：ESLint 放行
    expect(
      await lintCase(
        'export function c(cb) { try { return 1; } finally { const fn = () => { return 2; }; cb(fn()); } }\n'
      )
    ).toHaveLength(0);

    // finally 内部循环局部 break：ESLint 10.17.0 放行
    expect(
      await lintCase(
        'export function d() { try { return 1; } finally { for (const x of [1, 2]) { if (x === 1) break; } } }\n'
      )
    ).toHaveLength(0);

    // finally 内嵌 try/catch 中局部捕获的 throw：ESLint 10.17.0 仍保守报错
    expect(
      await lintCase(
        'export function e(log) { try { return 1; } finally { try { throw new Error("local"); } catch (err) { log(err); } } }\n'
      )
    ).toHaveLength(1);

    // 调用清理辅助函数（运行期可能抛错）：静态 AST 规则无法检出
    expect(
      await lintCase('export function f(cleanup) { try { return 1; } finally { cleanup(); } }\n')
    ).toHaveLength(0);
  });
});
