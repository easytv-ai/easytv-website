// 博客文章的纯解析逻辑：页面（import.meta.glob）和服务端路由（serverAssets）共用，不依赖运行环境。

/** 栏目顺序即列表页与 llms.txt 的展示顺序 */
export const BLOG_CATEGORIES = ['release', 'selfhost', 'engineering', 'license', 'compare'] as const
export type BlogCategory = typeof BLOG_CATEGORIES[number]

/** 博客只写简体中文和英文两份；其它语种按这里的规则取文 */
export const BLOG_LOCALES = ['zh', 'en'] as const

export function blogContentLocale(locale: string): 'zh' | 'en' {
  return locale.startsWith('zh') ? 'zh' : 'en'
}

export interface BlogFaq {
  question: string
  answer: string
}

export interface BlogPostMeta {
  slug: string
  title: string
  description: string
  category: BlogCategory
  tags: string[]
  /** 首次发布日期 YYYY-MM-DD */
  date: string
  /** 最后修改日期 YYYY-MM-DD */
  updated: string
}

export interface ParsedBlogPost extends BlogPostMeta {
  body: string
  faqs: BlogFaq[]
}

function parseList(value: string): string[] {
  return value
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map(item => item.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean)
}

export function parseBlogPost(slug: string, raw: string): ParsedBlogPost {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  const fm: Record<string, string> = {}
  for (const line of (match?.[1] ?? '').split(/\r?\n/)) {
    const i = line.indexOf(':')
    if (i === -1) continue
    fm[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '')
  }
  const body = (match ? match[2] ?? '' : raw).trim()
  const category = (BLOG_CATEGORIES as readonly string[]).includes(fm.category || '')
    ? fm.category as BlogCategory
    : 'engineering'
  return {
    slug,
    title: fm.title || slug,
    description: fm.description || '',
    category,
    tags: parseList(fm.tags || ''),
    date: fm.date || '',
    updated: fm.updated || fm.date || '',
    body,
    faqs: extractFaqs(body),
  }
}

const FAQ_HEADING = /^(常见问题|FAQ|Frequently asked questions)$/i

/** 「## 常见问题」下的每个三级标题算一问，到下一个标题为止的文字算回答 */
export function extractFaqs(body: string): BlogFaq[] {
  const faqs: BlogFaq[] = []
  let inFaq = false
  let inFence = false
  let current: { question: string, lines: string[] } | null = null
  const flush = () => {
    if (!current) return
    const answer = plainText(current.lines.join('\n'))
    if (answer) faqs.push({ question: current.question, answer })
    current = null
  }
  for (const line of body.split(/\r?\n/)) {
    if (line.trimStart().startsWith('```')) inFence = !inFence
    if (!inFence) {
      const h2 = line.match(/^##\s+(.+?)\s*$/)
      if (h2) {
        flush()
        inFaq = FAQ_HEADING.test(h2[1] || '')
        continue
      }
      const h3 = line.match(/^###\s+(.+?)\s*$/)
      if (h3 && inFaq) {
        flush()
        current = { question: plainText(h3[1] || ''), lines: [] }
        continue
      }
    }
    if (current) current.lines.push(line)
  }
  flush()
  return faqs
}

/** 去掉 Markdown 记号，留给结构化数据和摘要用 */
export function plainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function sortPosts<T extends { date: string, slug: string }>(posts: T[]): T[] {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
}

export function blogPath(slug?: string) {
  return slug ? `/blog/${slug}` : '/blog'
}
