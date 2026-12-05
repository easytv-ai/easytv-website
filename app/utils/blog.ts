import { marked } from 'marked'
import { slugifyHeading } from './docs'
import { DEFAULT_LOCALE } from './locales'
import { blogContentLocale, parseBlogPost, sortPosts, type BlogPostMeta, type ParsedBlogPost } from './blog-parse'

// 目录名即语种；文件名即地址里的 slug，发布后不改名
const sources = import.meta.glob('../../content/blog/*/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const parsed = new Map<string, ParsedBlogPost>()
for (const [key, raw] of Object.entries(sources)) {
  const match = key.replaceAll('\\', '/').match(/\/content\/blog\/([^/]+)\/([^/]+)\.md$/)
  if (!match) continue
  parsed.set(`${match[1]}/${match[2]}`, parseBlogPost(match[2]!, raw))
}

export interface BlogTocItem {
  id: string
  text: string
}

export interface RenderedBlogPost extends ParsedBlogPost {
  /** 正文实际取自哪个语种 */
  sourceLocale: string
  html: string
  toc: BlogTocItem[]
}

function find(locale: string, slug: string) {
  const first = blogContentLocale(locale)
  for (const code of [first, first === 'zh' ? 'en' : 'zh']) {
    const post = parsed.get(`${code}/${slug}`)
    if (post) return { post, sourceLocale: code }
  }
  return null
}

/** 这个语种是否有自己的正文；没有的语种页面照常能看，但不让搜索引擎收录 */
export function blogLocaleIsNative(locale: string) {
  return locale === blogContentLocale(locale)
}

export function listBlogPosts(locale: string): BlogPostMeta[] {
  const slugs = new Set([...parsed.keys()].map(key => key.split('/')[1]!))
  const posts: BlogPostMeta[] = []
  for (const slug of slugs) {
    const found = find(locale, slug)
    if (!found) continue
    const { body: _body, faqs: _faqs, ...meta } = found.post
    posts.push(meta)
  }
  return sortPosts(posts)
}

function localizeLinks(html: string, locale: string) {
  if (locale === DEFAULT_LOCALE) return html
  return html.replace(/href="\/(docs|blog)(?=[/"#])/g, `href="/${locale}/$1`)
}

export function loadBlogPost(locale: string, slug: string): RenderedBlogPost | null {
  const found = find(locale, slug)
  if (!found) return null
  const toc: BlogTocItem[] = []
  let html = marked.parse(found.post.body, { gfm: true, async: false }) as string
  html = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_m, depth: string, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, '').trim()
    const id = slugifyHeading(text)
    if (depth === '2') toc.push({ id, text })
    return `<h${depth} id="${id}">${inner}</h${depth}>`
  })
  html = html.replace(/<table>/g, '<div class="blog-table"><table>').replace(/<\/table>/g, '</table></div>')
  // 站外链接新窗口打开
  html = html.replace(/<a href="(https?:\/\/[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener"')
  html = localizeLinks(html, locale)
  return { ...found.post, sourceLocale: found.sourceLocale, html, toc }
}

export function blogNeighbors(locale: string, slug: string) {
  const posts = listBlogPosts(locale)
  const i = posts.findIndex(p => p.slug === slug)
  return {
    newer: i > 0 ? posts[i - 1]! : null,
    older: i >= 0 && i < posts.length - 1 ? posts[i + 1]! : null,
  }
}
