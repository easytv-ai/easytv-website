import { BLOG_CATEGORIES } from '../../app/utils/blog-parse'
import { readBlogPosts, readDocs, siteUrl } from '../utils/content'

// 给 AI 抓取用的站点索引，构建时预渲染成静态文件。全文在 /llms-full.txt。
export default defineEventHandler(async (event) => {
  const site = siteUrl(event)
  const [docs, posts, postsEn] = await Promise.all([readDocs('zh'), readBlogPosts('zh'), readBlogPosts('en')])
  const demo = String(useRuntimeConfig(event).public.demoUrl)
  const org = String(useRuntimeConfig(event).public.githubOrg)

  const lines = [
    '# EasyTV',
    '',
    '> EasyTV 是开源、可自托管的 AI 短剧创作平台：节点画布、一句话成片、3D 导演台、服务端合成，自带积分计费、模型定价与运营后台。产品仓库采用 AGPL-3.0 加商业许可的双许可。模型请求转发到部署者自己配置的 OpenAI 兼容网关。',
    '',
    `- 官方托管站：${demo}`,
    `- 源代码：${org}`,
    `- 全文版本：${site}/llms-full.txt`,
    `- English pages: ${site}/en`,
    `- 定价：${site}/pricing`,
    `- 用户协议：${site}/legal/terms`,
    `- 隐私政策：${site}/legal/privacy`,
    `- AI 功能使用规范：${site}/legal/ai-guidelines`,
    '',
    '## 文档',
    '',
    ...docs.map(d => `- [${d.title}](${site}/docs/${d.slug})${d.description ? `: ${d.description}` : ''}`),
  ]

  const names: Record<string, string> = { release: '版本说明', selfhost: '自部署实战', engineering: '技术分享', license: '开源与许可', compare: '选型对比' }
  for (const category of BLOG_CATEGORIES) {
    const group = posts.filter(p => p.category === category)
    if (!group.length) continue
    lines.push('', `## 博客 · ${names[category]}`, '')
    lines.push(...group.map(p => `- [${p.title}](${site}/blog/${p.slug}): ${p.description}`))
  }
  if (postsEn.length) {
    lines.push('', '## Blog (English)', '')
    lines.push(...postsEn.map(p => `- [${p.title}](${site}/en/blog/${p.slug}): ${p.description}`))
  }

  setHeader(event, 'content-type', 'text/plain; charset=utf-8')
  return `${lines.join('\n')}\n`
})
