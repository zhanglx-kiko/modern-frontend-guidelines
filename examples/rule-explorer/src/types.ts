export type RuleLevel = '强制' | '推荐' | '参考';

export type LevelFilter = 'ALL' | RuleLevel;

export type ChapterFilter = 'ALL' | string;

export type VerificationMethod = 'static' | 'type' | 'unit' | 'browser' | 'manual';

export type VerificationCoverage = 'full-for-scoped-condition' | 'partial' | 'manual-only';

export type RuleStatus = 'active' | 'deprecated' | 'replaced';

export interface RuleIndexItem {
  readonly id: string;
  readonly compactId: string;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly summaryEn: string;
  readonly level: RuleLevel;
  readonly chapter: string;
  readonly chapterTitleZh: string;
  readonly domain: string;
  readonly domainNameZh: string;
  readonly status: RuleStatus;
  readonly verificationMethods: readonly VerificationMethod[];
  readonly coverage: VerificationCoverage;
  readonly keywordsZh: readonly string[];
  readonly keywordsEn: readonly string[];
  readonly detailPath: string;
}

export interface RuleIndexDocument {
  readonly generatedBy: string;
  readonly handbookVersion: string;
  readonly totalRules: number;
  readonly levelCounts: Readonly<Record<RuleLevel, number>>;
  readonly rules: readonly RuleIndexItem[];
}

export interface FrameworkScopeItem {
  readonly name: string;
  readonly version?: string;
}

export interface RuleScope {
  readonly hosts: readonly string[];
  readonly phases: readonly string[];
  readonly languages: readonly string[];
  readonly languageVersion?: string | undefined;
  readonly browserBaseline?: string | undefined;
  readonly frameworks: readonly FrameworkScopeItem[];
  readonly metaFrameworks: readonly FrameworkScopeItem[];
  readonly scenarios: readonly string[];
}

export type TargetScopeId =
  | 'app-ts'
  | 'unit-test-ts'
  | 'e2e-test-ts'
  | 'node-js-scripts'
  | 'app-css'
  | 'react-tsx'
  | 'vue-sfc'
  | 'angular-ts'
  | 'svelte-sfc'
  | 'repo-root';

export interface RuleCheckerBinding {
  readonly tool: string;
  readonly ruleKey: string;
  readonly configRef: string;
  readonly optionsSummary?: string;
  readonly severity?: 'error' | 'warn';
  readonly requireTypeInfo?: boolean;
  readonly requiredOptions?: Readonly<Record<string, unknown>>;
  readonly targetScopes?: readonly TargetScopeId[];
  readonly targetPaths?: readonly string[];
  readonly excludedScopes?: readonly TargetScopeId[];
}

export interface RuleVerification {
  readonly methods: readonly VerificationMethod[];
  readonly coverage: VerificationCoverage;
  readonly coverageSummary: string;
  readonly checkers: readonly RuleCheckerBinding[];
  readonly fixtures: readonly string[];
  readonly tests: readonly string[];
  readonly manualReviewPoints: readonly string[];
}

export interface RuleExceptions {
  readonly allowed: boolean;
  readonly summary: string;
  readonly conditions: readonly string[];
  readonly approvalAndVerification: string;
}

export interface RuleSourceEntry {
  readonly key: string;
  readonly type: string;
  readonly name: string;
  readonly url: string | null;
  readonly section: string;
  readonly appliesToVersion: string | null;
  readonly verifiedAt: string;
  readonly basis: string;
  readonly boundary: string;
}

export interface RuleDetailSections {
  readonly specification: string;
  readonly rationale: string;
  readonly compliantExamples: string;
  readonly nonCompliantExamples: string;
  readonly exceptionsDetail: string;
  readonly verificationBoundary: string;
}

export interface RuleDetailDocument {
  readonly generatedBy: string;
  readonly handbookVersion: string;
  readonly id: string;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly summaryEn: string;
  readonly level: RuleLevel;
  readonly chapter: string;
  readonly chapterTitleZh: string;
  readonly domain: string;
  readonly domainNameZh: string;
  readonly status: RuleStatus;
  readonly introducedIn: string;
  readonly scope: RuleScope;
  readonly sections: RuleDetailSections;
  readonly exceptions: RuleExceptions;
  readonly verification: RuleVerification;
  readonly sources: readonly RuleSourceEntry[];
  readonly relatedRules: readonly string[];
}

export type DataErrorKind =
  'request-error' | 'network' | 'http' | 'body-read' | 'invalid-json' | 'invalid-contract';

export class RuleDataError extends Error {
  public readonly kind: DataErrorKind;
  public readonly httpStatus?: number | undefined;
  public readonly targetId?: string | undefined;

  public constructor(
    kind: DataErrorKind,
    message: string,
    options?: { httpStatus?: number | undefined; targetId?: string | undefined; cause?: unknown }
  ) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'RuleDataError';
    this.kind = kind;
    this.httpStatus = options?.httpStatus;
    this.targetId = options?.targetId;
  }
}

export interface ExplorerErrorState {
  readonly kind: DataErrorKind;
  readonly message: string;
  readonly httpStatus?: number | undefined;
  readonly targetId?: string | undefined;
}

export interface ExplorerState {
  readonly indexLoading: boolean;
  readonly indexError: ExplorerErrorState | null;
  readonly handbookVersion: string | null;
  readonly rules: readonly RuleIndexItem[];
  readonly query: string;
  readonly levelFilter: LevelFilter;
  readonly chapterFilter: ChapterFilter;
  readonly filteredRules: readonly RuleIndexItem[];
  readonly selectedRuleId: string | null;
  readonly detailLoading: boolean;
  readonly detail: RuleDetailDocument | null;
  readonly detailError: ExplorerErrorState | null;
}

export interface RuleDataLoader {
  loadIndex(signal?: AbortSignal): Promise<RuleIndexDocument>;
  loadRuleDetail(ruleId: string, signal?: AbortSignal): Promise<RuleDetailDocument>;
}
