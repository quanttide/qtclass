/**
 * 常见问题服务：读支持域问答档案的公开读口，只出在位且已上架的条目。
 *
 * 数据源：GET /qtcloud-support/faqs。公开接口无需令牌；本端只留学员要看的
 * question / answer / conditions，来源与置信等档案内部字段不往页面上带。
 */
const DEFAULT_BASE_URL = 'https://api.quanttide.com/qtcloud-support'

/** 支持域网关：默认生产；需要指别处时构建注入 QTCLOUD_SUPPORT_API_BASE_URL */
export function supportApiBase(): string {
  const fromEnv = import.meta.env.QTCLOUD_SUPPORT_API_BASE_URL
  const base = fromEnv && fromEnv.trim() ? fromEnv.trim() : DEFAULT_BASE_URL
  return base.replace(/\/+$/, '')
}

/** 问答加载异常：message 可直接展示 */
export class FaqError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
  }
}

export interface FaqCondition {
  when: string
  answer: string
}

export interface Faq {
  slug: string
  question: string
  answer: string
  conditions: FaqCondition[]
}

function parseConditions(value: unknown): FaqCondition[] {
  if (!Array.isArray(value)) return []
  const out: FaqCondition[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const when = (item as Record<string, unknown>).when
    const answer = (item as Record<string, unknown>).answer
    if (typeof when === 'string' && when.trim() && typeof answer === 'string' && answer.trim()) {
      out.push({ when, answer })
    }
  }
  return out
}

/** 解析 GET /faqs 的数组载荷：只认 question / answer / conditions，坏条目跳过 */
export function parseFaqs(body: unknown): Faq[] {
  if (!Array.isArray(body)) {
    throw new FaqError('常见问题数据格式不对，请稍后再试')
  }
  const out: Faq[] = []
  for (const item of body) {
    if (!item || typeof item !== 'object') continue
    const raw = item as Record<string, unknown>
    const slug = raw.slug
    const question = raw.question
    const answer = raw.answer
    if (
      typeof slug !== 'string' ||
      typeof question !== 'string' ||
      !question.trim() ||
      typeof answer !== 'string' ||
      !answer.trim()
    ) {
      continue
    }
    out.push({ slug, question, answer, conditions: parseConditions(raw.conditions) })
  }
  return out
}

/** 拉已上架的常见问题；公开读口，不带令牌 */
export async function listFaqs(): Promise<Faq[]> {
  let resp: Response
  try {
    resp = await fetch(`${supportApiBase()}/faqs`, {
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new FaqError('连不上常见问题服务，请检查网络后重试')
  }
  if (!resp.ok) {
    throw new FaqError(messageOf(resp.status), resp.status)
  }
  let body: unknown
  try {
    body = await resp.json()
  } catch {
    throw new FaqError('常见问题数据读不出来，请稍后再试')
  }
  return parseFaqs(body)
}

function messageOf(status: number): string {
  switch (status) {
    case 502:
    case 503:
    case 504:
      return '常见问题服务正在唤醒，稍后再试'
    default:
      return '常见问题加载失败，请稍后再试'
  }
}
