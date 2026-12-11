import { BLOG_LOCALES } from '../../app/utils/blog-parse'
import { DOC_PAGES } from '../../app/utils/docs'
import { SITE_LOCALES, localePrefix } from '../../app/utils/locales'
import { readBlogPosts } from '../utils/content'

// 构建时预渲染成静态文件。每个地址带上全部语种的 hreflang 互指。
// 博客只有简体中文和英文两份正文，其它语种的博客页不进站点地图。
export default defineEventHandler(async (event) => {
  const site = String(useRuntimeConfig(event).public.siteUrl).replace(/\/$/, '')
  const paths = ['', '/docs', '/brand', '/pricing', '/legal/terms', '/legal/privacy', '/legal/ai-guidelines', ...DOC_PAGES.map(p => `/docs/${p.slug}`)]
  const loc = (code: string, path: string) => `${site}${localePrefix(code)}${path}` || site
  type Locale = { code: string, language: string }

  const entry = (path: string, locales: readonly Locale[], lastmod?: string) => locales.map((l) => {
    const alternates = locales
      .map(a => `    <xhtml:link rel="alternate" hreflang="${a.language}" href="${loc(a.code, path)}"/>`)
      .join('\n')
    const mod = lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''
    return `  <url>\n    <loc>${loc(l.code, path)}</loc>\n${mod}${alternates}\n  </url>`
  })

  const urls = paths.flatMap(path => entry(path, SITE_LOCALES))

  const blogLocales = SITE_LOCALES.filter(l => (BLOG_LOCALES as readonly string[]).includes(l.code))
  const posts = { zh: await readBlogPosts('zh'), en: await readBlogPosts('en') }
  urls.push(...entry('/blog', blogLocales))
  for (const slug of new Set([...posts.zh, ...posts.en].map(p => p.slug))) {
    const having = blogLocales.filter(l => posts[l.code as 'zh' | 'en'].some(p => p.slug === slug))
    const lastmod = [...posts.zh, ...posts.en].filter(p => p.slug === slug).map(p => p.updated).sort().pop()
    urls.push(...entry(`/blog/${slug}`, having, lastmod))
  }

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`
})
