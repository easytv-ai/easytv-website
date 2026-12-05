import { readBlogPosts, siteUrl } from '../../utils/content'

const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// 中文博客的 RSS，构建时预渲染。
export default defineEventHandler(async (event) => {
  const site = siteUrl(event)
  const posts = await readBlogPosts('zh')
  const items = posts.map(p => `  <item>
    <title>${escapeXml(p.title)}</title>
    <link>${site}/blog/${p.slug}</link>
    <guid>${site}/blog/${p.slug}</guid>
    <pubDate>${new Date(`${p.date}T00:00:00Z`).toUTCString()}</pubDate>
    <description>${escapeXml(p.description)}</description>
  </item>`).join('\n')
  setHeader(event, 'content-type', 'application/rss+xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>EasyTV 博客</title>
  <link>${site}/blog</link>
  <description>EasyTV 的版本说明、自部署实战、技术分享与开源许可问答。</description>
  <language>zh-CN</language>
${items}
</channel>
</rss>
`
})
