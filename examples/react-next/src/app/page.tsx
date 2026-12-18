import { headers } from 'next/headers';
import { RuleChecklistClient } from '../components/RuleChecklistClient';
import { normalizeLevelFilter, resolveDemoViewer } from '../lib/filter';
import { loadRulesOnServer } from '../lib/rules-server';

export const dynamic = 'force-dynamic';

interface PageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function pickSingleParam(value: string | string[] | undefined): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  return '';
}

/**
 * Next.js App Router 服务端页面（FE-SSR-001 / FE-SSR-002）：
 * - 每次请求独立解析 headers 与 searchParams，零模块级可变用户状态；
 * - 演示 viewer 仅作视图标识展示与本地存储分区，不承担任何认证或鉴权语义。
 */
export default async function HomePage({ searchParams }: PageProps) {
  const [resolvedParams, headerStore] = await Promise.all([searchParams, headers()]);
  const initialRules = loadRulesOnServer();
  const initialQuery = pickSingleParam(resolvedParams.q);
  const initialLevel = normalizeLevelFilter(pickSingleParam(resolvedParams.level));
  const viewerLabel = resolveDemoViewer(resolvedParams.viewer, headerStore.get('x-demo-viewer'));

  return (
    <main className="page-container">
      <header className="page-header">
        <p className="eyebrow">
          Modern Frontend Guidelines · React 19 + Next.js 16 App Router 样板
        </p>
        <h1>前端规范目录与待复核清单（React / Next.js）</h1>
        <p className="viewer-banner" data-testid="ssr-viewer-banner">
          服务端请求隔离演示身份（非鉴权）：<strong>{viewerLabel}</strong> · 已由 Server Component
          载入 <strong>{initialRules.length}</strong> 条正式规则
        </p>
      </header>

      <RuleChecklistClient
        key={viewerLabel}
        initialRules={initialRules}
        initialQuery={initialQuery}
        initialLevel={initialLevel}
        viewerLabel={viewerLabel}
      />
    </main>
  );
}
