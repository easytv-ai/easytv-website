<script setup lang="ts">
// 博客文章页。结构化数据给搜索引擎和 AI 引用：文章、面包屑，有「常见问题」小节时再加问答。
import { blogNeighbors, loadBlogPost } from '~/utils/blog'
import { blogPath } from '~/utils/blog-parse'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const config = useRuntimeConfig()

const slug = computed(() => String(route.params.slug || ''))
const post = computed(() => loadBlogPost(locale.value, slug.value))
if (!post.value) {
  throw createError({ statusCode: 404, statusMessage: 'Post not found' })
}

const around = computed(() => blogNeighbors(locale.value, slug.value))
const fallback = computed(() => !!post.value && post.value.sourceLocale !== locale.value)
const site = String(config.public.siteUrl).replace(/\/$/, '')
const url = computed(() => `${site}${localePath(blogPath(slug.value))}`)

useSeoMeta({
  title: () => `${post.value?.title || ''} · EasyTV`,
  description: () => post.value?.description || '',
  ogTitle: () => post.value?.title || '',
  ogDescription: () => post.value?.description || '',
  ogType: 'article',
  articlePublishedTime: () => post.value?.date,
  articleModifiedTime: () => post.value?.updated,
  robots: () => fallback.value ? 'noindex, follow' : 'index, follow',
})

const jsonLd = computed(() => {
  const p = post.value
  if (!p) return []
  const publisher = { '@type': 'Organization', 'name': 'EasyTV', 'url': site, 'logo': { '@type': 'ImageObject', 'url': `${site}/brand/easytv-icon-color.png` } }
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'BlogPosting',
      'headline': p.title,
      'description': p.description,
      'datePublished': p.date,
      'dateModified': p.updated,
      'inLanguage': p.sourceLocale,
      'keywords': p.tags.join(', '),
      'articleSection': t(`blog.categories.${p.category}`),
      'mainEntityOfPage': url.value,
      'image': `${site}/og-image.png`,
      'author': publisher,
      publisher,
    },
    {
      '@type': 'BreadcrumbList',
      'itemListElement': [
        { '@type': 'ListItem', 'position': 1, 'name': 'EasyTV', 'item': `${site}${localePath('/')}` },
        { '@type': 'ListItem', 'position': 2, 'name': t('nav.blog'), 'item': `${site}${localePath('/blog')}` },
        { '@type': 'ListItem', 'position': 3, 'name': p.title, 'item': url.value },
      ],
    },
  ]
  if (p.faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      'mainEntity': p.faqs.map(f => ({
        '@type': 'Question',
        'name': f.question,
        'acceptedAnswer': { '@type': 'Answer', 'text': f.answer },
      })),
    })
  }
  return graph
})

useHead({
  script: [{
    type: 'application/ld+json',
    innerHTML: () => JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLd.value }),
  }],
})
</script>

<template>
  <div>
    <BlogHeader />
    <main v-if="post" class="container-x pb-24">
      <div class="blog-layout">
        <article class="blog-article">
          <NuxtLink :to="localePath('/blog')" class="blog-back">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            {{ t('blog.back') }}
          </NuxtLink>
          <p v-if="fallback" class="blog-note">{{ t('blog.fallback') }}</p>
          <div class="blog-row-meta mt-6">
            <span class="blog-tag">{{ t(`blog.categories.${post.category}`) }}</span>
            <span>{{ t('blog.published') }} <time :datetime="post.date">{{ post.date }}</time></span>
            <span v-if="post.updated !== post.date">{{ t('blog.updated') }} <time :datetime="post.updated">{{ post.updated }}</time></span>
          </div>
          <h1 class="blog-title">{{ post.title }}</h1>
          <p class="blog-lead">{{ post.description }}</p>
          <!-- eslint-disable-next-line vue/no-v-html -- 正文由仓库内的 Markdown 渲染，不含用户输入 -->
          <div class="blog-prose" v-html="post.html" />

          <nav v-if="around.newer || around.older" class="blog-pager">
            <NuxtLink v-if="around.older" :to="localePath(blogPath(around.older.slug))" class="blog-pager-link">
              <span class="blog-pager-k">{{ t('blog.older') }}</span>
              <span>{{ around.older.title }}</span>
            </NuxtLink>
            <NuxtLink v-if="around.newer" :to="localePath(blogPath(around.newer.slug))" class="blog-pager-link is-next">
              <span class="blog-pager-k">{{ t('blog.newer') }}</span>
              <span>{{ around.newer.title }}</span>
            </NuxtLink>
          </nav>
        </article>

        <aside v-if="post.toc.length" class="blog-toc">
          <div class="blog-toc-title">{{ t('blog.toc') }}</div>
          <a v-for="item in post.toc" :key="item.id" :href="`#${item.id}`">{{ item.text }}</a>
        </aside>
      </div>
    </main>
    <SiteFooter />
  </div>
</template>
