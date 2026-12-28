/**
 * 学员作品服务：学习 Tab「学员作品」的数据层。
 *
 * 两种部署形态（由构建环境决定，仓库约定变量不带 VITE_ 前缀，见 vite.config.ts injectEnv）：
 * - 默认走 qtclass-provider 同源聚合：`QTCLASS_API_BASE_URL`（生产为 https://api.quanttide.com/qtclass）
 *   提供 `/portfolios` 与 `/learners/{l}/portfolios/{w}`（provider v0.6.1）；
 * - 设置 `QTCLOUD_LEARN_API_BASE_URL` 时直连学习云（降级路径）：作品列表走 `/artifacts`，
 *   学员目录与作品档案走学习云同源的 `/learners`、`/learners/{l}/portfolios/{w}`。
 *
 * 本文件只负责取数与 snake_case→camelCase 映射；渲染/重试在组件与 contentFetch。
 */
import { CONTENT_API_BASE_URL } from './content'

/** 学员作品的前端模型（组件只认这个形状）。 */
export interface Portfolio {
  id: string
  learnerId: string
  classId: string
  className: string
  title: string
  note: string
  state: string
  /** 作品公开 slug（详情路由末段）；缺失时卡片回退外链。 */
  slug?: string
  /** 学员公开 slug（详情路由前段）；由 /learners 目录 join 得到，缺失时不可站内跳转。 */
  learnerSlug?: string
  learnerName?: string
  /** provider 内容端点（按请求从 Gitea 读取；可能是绝对 FC 地址）。 */
  hostedUrl?: string
  contentKind?: string
  entryPath?: string
  linkStatus?: string
  /** 原始第三方出处，始终保留，用于死链/无托管时回退。 */
  url: string
}

export class PortfolioError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
    this.name = 'PortfolioError'
  }
}

interface EnvLike {
  QTCLASS_API_BASE_URL?: string
  QTCLOUD_LEARN_API_BASE_URL?: string
}

export interface ResolvedBases {
  /** qtclass-provider 基址（作品聚合代理）。 */
  qtclass: string
  /** 学习云基址（学员目录；直连模式下也是作品基址）。 */
  learn: string
  /** 是否显式直连学习云降级。 */
  directLearn: boolean
}

const PRODUCTION_LEARN_BASE = 'https://api.quanttide.com/qtcloud-learn'

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '')
}

/** 由 qtclass 基址的同源网关推导学习云基址（与 services/content.ts 的推导保持一致）。 */
function deriveLearnBase(qtclassBase: string): string {
  try {
    return trimTrailingSlash(new URL(qtclassBase).origin) + '/qtcloud-learn'
  } catch {
    return PRODUCTION_LEARN_BASE
  }
}

/**
 * 纯函数解析两个上游基址，便于单测覆盖环境分支。
 * 学习云基址始终由 qtclass 基址的同源网关推导（避免依赖模块加载期固定的
 * LEARN_API_BASE_URL 造成测试/构建态污染）；显式 QTCLOUD_LEARN_API_BASE_URL 直连时覆盖。
 */
export function resolveBases(env: EnvLike): ResolvedBases {
  const qtclass = trimTrailingSlash(env.QTCLASS_API_BASE_URL?.trim() || CONTENT_API_BASE_URL || 'http://localhost:8080')
  const direct = env.QTCLOUD_LEARN_API_BASE_URL?.trim() || ''
  const learn = trimTrailingSlash(direct || deriveLearnBase(qtclass))
  return { qtclass, learn, directLearn: direct !== '' }
}

/** 运行时把学习云/qtclass 透传的 snake_case 记录映射成 Portfolio；缺字段给安全默认值。 */
export function parsePortfolio(raw: unknown): Portfolio {
  const r = (raw ?? {}) as Record<string, unknown>
  const str = (key: string): string => {
    const v = r[key]
    return typeof v === 'string' ? v : v == null ? '' : String(v)
  }
  const opt = (key: string): string | undefined => {
    const v = str(key).trim()
    return v === '' ? undefined : v
  }
  return {
    id: str('id'),
    learnerId: str('learner_id'),
    classId: str('class_id'),
    className: str('class_name') || str('class_id'),
    title: str('title'),
    note: str('note'),
    state: str('state'),
    url: str('url'),
    ...(opt('slug') ? { slug: opt('slug') } : {}),
    ...(opt('hosted_url') ? { hostedUrl: opt('hosted_url') } : {}),
    ...(opt('content_kind') ? { contentKind: opt('content_kind') } : {}),
    ...(opt('entry_path') ? { entryPath: opt('entry_path') } : {}),
    ...(opt('link_status') ? { linkStatus: opt('link_status') } : {}),
    // 若上游（未来）直接带 camel 字段也兼容。
    ...(opt('learner_slug') ? { learnerSlug: opt('learner_slug') } : {}),
    ...(opt('learner_name') ? { learnerName: opt('learner_name') } : {}),
  }
}

interface LearnerDirectoryEntry {
  slug?: string
  name?: string
}

async function fetchLearnerDirectory(base: string, signal?: AbortSignal): Promise<Map<string, LearnerDirectoryEntry>> {
  const resp = await fetch(`${base}/learners`, { signal })
  if (!resp.ok) throw new PortfolioError(`加载学员目录失败（HTTP ${resp.status}）`, resp.status)
  const rows = (await resp.json()) as Array<{ id?: string; slug?: string; name?: string }>
  const map = new Map<string, LearnerDirectoryEntry>()
  for (const row of Array.isArray(rows) ? rows : []) {
    if (row?.id) map.set(row.id, { slug: row.slug, name: row.name })
  }
  return map
}

async function getJSON(url: string, signal?: AbortSignal): Promise<unknown> {
  const resp = await fetch(url, { signal })
  if (!resp.ok) {
    let detail = ''
    try {
      detail = (await resp.json()) as unknown as string
    } catch {
      // 非 JSON 错误体忽略，用状态码构造 PortfolioError。
    }
    throw new PortfolioError(detail || `请求失败（HTTP ${resp.status}）`, resp.status)
  }
  return resp.json()
}

/**
 * 列出全部学员作品，并 join 学员目录补 learnerSlug/learnerName（详情路由需要）。
 * 学员目录失败不致命：作品仍返回，只是缺 learnerSlug，卡片回退外链。
 */
export async function listPortfolios(signal?: AbortSignal): Promise<Portfolio[]> {
  const bases = resolveBases(import.meta.env as unknown as EnvLike)
  const artifactURL = bases.directLearn ? `${bases.learn}/artifacts` : `${bases.qtclass}/portfolios`

  const [rawArtifacts, directory] = await Promise.all([
    getJSON(artifactURL, signal) as Promise<unknown[]>,
    fetchLearnerDirectory(bases.learn, signal).catch(() => new Map<string, LearnerDirectoryEntry>()),
  ])

  const rows = Array.isArray(rawArtifacts) ? rawArtifacts : []
  return rows.map((raw) => {
    const p = parsePortfolio(raw)
    const learner = p.learnerId ? directory.get(p.learnerId) : undefined
    if (learner?.slug && !p.learnerSlug) p.learnerSlug = learner.slug
    if (learner?.name && !p.learnerName) p.learnerName = learner.name
    return p
  })
}

/** 读取单件作品公开档案（两形态路径一致：/learners/{slug}/portfolios/{work}）。 */
export async function getPortfolio(
  learnerSlug: string,
  workSlug: string,
  signal?: AbortSignal,
): Promise<Portfolio> {
  const bases = resolveBases(import.meta.env as unknown as EnvLike)
  const base = bases.directLearn ? bases.learn : bases.qtclass
  const path = `/learners/${encodeURIComponent(learnerSlug)}/portfolios/${encodeURIComponent(workSlug)}`
  const raw = await getJSON(`${base}${path}`, signal)
  return parsePortfolio(raw)
}
