import { readBlogPosts, readDocs, siteUrl } from '../utils/content'

// 文档与博客的中文全文，一篇接一篇，供 AI 一次读完。
export default defineEventHandler(async (event) => {
  const site = siteUrl(event)
  const [docs, posts] = await Promise.all([readDocs('zh'), readBlogPosts('zh')])
  const parts = ['# EasyTV 文档与博客全文', '']
  for (const d of docs) {
    parts.push(`# ${d.title}`, '', `来源：${site}/docs/${d.slug}`, '')
    if (d.description) parts.push(d.description, '')
    parts.push(d.body, '', '---', '')
  }
  for (const p of posts) {
    parts.push(`# ${p.title}`, '', `来源：${site}/blog/${p.slug}`, `更新日期：${p.updated}`, '', p.description, '', p.body, '', '---', '')
  }
  setHeader(event, 'content-type', 'text/plain; charset=utf-8')
  return `${parts.join('\n').trim()}\n`
})
