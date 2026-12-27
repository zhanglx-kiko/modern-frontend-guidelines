import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitepress';
import { createMiniSearchConfig } from './search-tokenizer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

function loadSiteMetadataFromHandbook(): {
  handbookVersion: string;
  totalRules: number;
  totalChapters: number;
} {
  const rulesJsonPath = path.join(repoRoot, 'generated/rules.json');
  if (fs.existsSync(rulesJsonPath)) {
    const raw = JSON.parse(fs.readFileSync(rulesJsonPath, 'utf8')) as {
      handbookVersion?: string;
      totalRules?: number;
      chapters?: unknown[];
    };
    return {
      handbookVersion: raw.handbookVersion ?? '1.0.0',
      totalRules: typeof raw.totalRules === 'number' ? raw.totalRules : 0,
      totalChapters: Array.isArray(raw.chapters) ? raw.chapters.length : 0
    };
  }
  const chaptersJson = JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'handbook/chapters.json'), 'utf8')
  ) as { handbookVersion?: string; chapters?: unknown[] };
  return {
    handbookVersion: chaptersJson.handbookVersion ?? '1.0.0',
    totalRules: 0,
    totalChapters: Array.isArray(chaptersJson.chapters) ? chaptersJson.chapters.length : 0
  };
}

const siteMeta = loadSiteMetadataFromHandbook();

function normalizeBasePath(input?: string): string {
  const trimmed = (input || '/modern-frontend-guidelines/').trim();
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

const base = normalizeBasePath(process.env.VITEPRESS_BASE);

export default defineConfig({
  title: '现代前端开发手册（凌霄版）',
  description: `Modern Frontend Guidelines — ${siteMeta.totalChapters} 章 ${siteMeta.totalRules} 条可执行现代前端工程规范、框架样板、Agent Skill 与质量门禁体系（v${siteMeta.handbookVersion}）`,
  base,
  cleanUrls: false,
  lastUpdated: false,
  ignoreDeadLinks: false,

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` }],
    ['meta', { name: 'theme-color', content: '#0f52ba' }]
  ],

  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      themeConfig: {
        siteTitle: '现代前端开发手册（凌霄版）',
        nav: [
          { text: '手册总览', link: '/guide/overview' },
          { text: '快速接入', link: '/getting-started' },
          { text: '框架样板', link: '/examples' },
          { text: '场景清单', link: '/scenarios' },
          { text: 'AI 与 Skill', link: '/ai-and-skills' },
          { text: '门禁字典', link: '/guide/appendix-gates' },
          { text: '参与贡献', link: '/contributing' }
        ],
        sidebar: [
          {
            text: '开始使用',
            items: [
              { text: '快速接入指南', link: '/getting-started' },
              { text: '手册总览与凡例', link: '/guide/overview' },
              { text: '框架样板与渲染验证', link: '/examples' },
              { text: '场景与开发审核清单', link: '/scenarios' },
              { text: 'AI 工具模板与 Agent Skill', link: '/ai-and-skills' },
              { text: '贡献与治理流程', link: '/contributing' }
            ]
          },
          {
            text: '一、基础语言与核心 Web（01–05）',
            items: [
              { text: '01 通用编程规约', link: '/guide/ch01' },
              { text: '02 HTML、语义化与 DOM', link: '/guide/ch02' },
              { text: '03 CSS、现代布局与样式工程', link: '/guide/ch03' },
              { text: '04 JavaScript 现代语法与运行机制', link: '/guide/ch04' },
              { text: '05 TypeScript 类型系统与工程实践', link: '/guide/ch05' }
            ]
          },
          {
            text: '二、组件与主流框架专项（06–10）',
            items: [
              { text: '06 组件设计、状态管理与数据流', link: '/guide/ch06' },
              { text: '07 React 专项', link: '/guide/ch07' },
              { text: '08 Vue 专项', link: '/guide/ch08' },
              { text: '09 Angular 专项', link: '/guide/ch09' },
              { text: '10 Svelte 专项', link: '/guide/ch10' }
            ]
          },
          {
            text: '三、SSR、网络、交互、性能与安全（11–15）',
            items: [
              { text: '11 Next.js、Nuxt、SvelteKit 与 SSR', link: '/guide/ch11' },
              { text: '12 网络请求、API 契约与异步协同', link: '/guide/ch12' },
              { text: '13 UI、交互、表单、可访问性与动效', link: '/guide/ch13' },
              { text: '14 浏览器兼容、性能与资源管理', link: '/guide/ch14' },
              { text: '15 前端安全编码', link: '/guide/ch15' }
            ]
          },
          {
            text: '四、工程、架构、测试、AI 与门禁（16–20）',
            items: [
              { text: '16 Node.js 工程环境与依赖治理', link: '/guide/ch16' },
              { text: '17 工程架构与大型项目治理', link: '/guide/ch17' },
              { text: '18 单元测试、组件测试与端到端测试', link: '/guide/ch18' },
              { text: '19 AI 智能体协同编码专项', link: '/guide/ch19' },
              { text: '20 可执行规则字典与自动化质量门禁', link: '/guide/ch20' }
            ]
          },
          {
            text: '附录与双语速查',
            items: [
              { text: '可执行门禁映射与来源登记', link: '/guide/appendix-gates' },
              { text: 'English Rule Quick Reference', link: '/en/rule-reference' }
            ]
          }
        ],
        outline: {
          level: [2, 3],
          label: '本页目录'
        },
        docFooter: {
          prev: '上一页',
          next: '下一页'
        },
        footer: {
          message: `以 Apache License 2.0 协议开源（v${siteMeta.handbookVersion}，尚未正式发布）`,
          copyright: 'Modern Frontend Guidelines (Lingxiao Edition)'
        }
      }
    },
    en: {
      label: 'English',
      lang: 'en-US',
      link: '/en/',
      title: 'Modern Frontend Guidelines',
      description: `Lingxiao Edition (v${siteMeta.handbookVersion}) — ${siteMeta.totalRules} executable frontend engineering rules across ${siteMeta.totalChapters} chapters, runnable framework examples, and offline Agent Skill.`,
      themeConfig: {
        siteTitle: 'Modern Frontend Guidelines',
        nav: [
          { text: 'Home', link: '/en/' },
          { text: 'Getting Started', link: '/en/getting-started' },
          { text: 'Scenarios', link: '/en/scenarios' },
          { text: 'AI tasks', link: '/en/ai' },
          { text: 'Rule Quick Reference', link: '/en/rule-reference' },
          { text: '中文完整手册', link: '/guide/overview' }
        ],
        sidebar: [
          {
            text: 'English Guide',
            items: [
              { text: 'Overview', link: '/en/' },
              { text: 'Getting Started', link: '/en/getting-started' },
              { text: 'Scenarios', link: '/en/scenarios' },
              { text: 'AI tasks', link: '/en/ai' },
              {
                text: `Rule Quick Reference (${siteMeta.totalRules} Rules)`,
                link: '/en/rule-reference'
              }
            ]
          },
          {
            text: 'Authoritative Chinese Manual',
            items: [
              { text: 'Manual Overview (ZH)', link: '/guide/overview' },
              { text: 'Gate Matrix & Sources (ZH)', link: '/guide/appendix-gates' }
            ]
          }
        ],
        footer: {
          message: `Licensed under Apache License 2.0 (v${siteMeta.handbookVersion}, not yet formally released)`,
          copyright: 'Modern Frontend Guidelines (Lingxiao Edition)'
        }
      }
    }
  },

  themeConfig: {
    i18nRouting: false,
    search: {
      provider: 'local',
      options: {
        detailedView: true,
        miniSearch: {
          options: createMiniSearchConfig().options
        },
        locales: {
          root: {
            translations: {
              button: {
                buttonText: '搜索规则、关键字或工具键（如 FE-API-001、水合）',
                buttonAriaLabel: '搜索文档'
              },
              modal: {
                displayDetails: '显示详细摘要',
                noResultsText: '未找到匹配的规则或文档内容',
                resetButtonTitle: '清除查询条件',
                footer: {
                  selectText: '跳转',
                  navigateText: '切换',
                  closeText: '关闭'
                }
              }
            }
          },
          en: {
            translations: {
              button: {
                buttonText: 'Search rules, keywords, or lint keys (e.g. FE-TS-001)',
                buttonAriaLabel: 'Search documentation'
              }
            }
          }
        }
      }
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/zhanglx-kiko/modern-frontend-guidelines' }
    ]
  }
});
