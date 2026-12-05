import { parseBlogPost, sortPosts, type ParsedBlogPost } from '../../app/utils/blog-parse'
import { DOC_PAGES, parseFrontmatter } from '../../app/utils/docs'

// 服务端路由（sitemap、llms.txt、订阅源）读正文走 nitro.serverAssets，构建时打进产物。

export async function readBlogPosts(locale: 'zh' | 'en'): Promise<ParsedBlogPost[]> {
  const storage = useStorage('assets:blog')
  const keys = (await storage.getKeys()).filter(key => key.startsWith(`${locale}:`) && key.endsWith('.md'))
  const posts = await Promise.all(keys.map(async (key) => {
    const raw = await storage.getItem(key)
    return parseBlogPost(key.slice(locale.length + 1, -3), String(raw ?? ''))
  }))
  return sortPosts(posts)
}

export interface DocEntry {
  slug: string
  title: string
  description: string
  body: string
}

/** 文档按侧栏顺序给出；接口目录页没有 Markdown 正文，跳过 */
export async function readDocs(locale: 'zh' | 'en'): Promise<DocEntry[]> {
  const storage = useStorage('assets:docs')
  const docs: DocEntry[] = []
  for (const page of DOC_PAGES) {
    const raw = await storage.getItem(`${locale}:${page.slug}.md`)
    if (!raw) continue
    const { title, description, body } = parseFrontmatter(String(raw))
    docs.push({ slug: page.slug, title: title || page.slug, description, body })
  }
  return docs
}

export function siteUrl(event: Parameters<typeof useRuntimeConfig>[0]) {
  return String(useRuntimeConfig(event).public.siteUrl).replace(/\/$/, '')
}
