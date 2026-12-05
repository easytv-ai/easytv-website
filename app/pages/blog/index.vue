<script setup lang="ts">
// 博客列表：按发布日期倒序，一行一篇。正文在 content/blog/<语种>/。
import { listBlogPosts, blogLocaleIsNative } from '~/utils/blog'
import { blogPath } from '~/utils/blog-parse'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()

const posts = computed(() => listBlogPosts(locale.value))
const site = String(config.public.siteUrl).replace(/\/$/, '')

useSeoMeta({
  title: () => t('blog.title'),
  description: () => t('blog.subtitle'),
  ogTitle: () => t('blog.title'),
  ogDescription: () => t('blog.subtitle'),
  // 没有自己正文的语种只是把原文再摆一遍，不让搜索引擎收录
  robots: () => blogLocaleIsNative(locale.value) ? 'index, follow' : 'noindex, follow',
})
useHead({
  link: [{ rel: 'alternate', type: 'application/rss+xml', title: 'EasyTV Blog', href: `${site}/blog/feed.xml` }],
  script: [{
    type: 'application/ld+json',
    innerHTML: () => JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Blog',
      'name': t('blog.title'),
      'description': t('blog.subtitle'),
      'url': `${site}${localePath('/blog')}`,
      'inLanguage': locale.value,
      'publisher': { '@type': 'Organization', 'name': 'EasyTV', 'url': site },
      'blogPost': posts.value.map(p => ({
        '@type': 'BlogPosting',
        'headline': p.title,
        'datePublished': p.date,
        'dateModified': p.updated,
        'url': `${site}${localePath(blogPath(p.slug))}`,
      })),
    }),
  }],
})
</script>

<template>
  <div>
    <BlogHeader />
    <main class="container-x pb-24">
      <section class="py-14 sm:py-20">
        <span class="eyebrow">{{ t('blog.eyebrow') }}</span>
        <h1 class="h-display mt-6">{{ t('blog.title') }}</h1>
        <p class="lead mt-5 max-w-2xl">{{ t('blog.subtitle') }}</p>
      </section>

      <p v-if="!posts.length" style="color: var(--fg-3)">{{ t('blog.empty') }}</p>
      <ul v-else class="blog-list">
        <li v-for="p in posts" :key="p.slug">
          <NuxtLink :to="localePath(blogPath(p.slug))" class="blog-row">
            <div class="blog-row-meta">
              <time :datetime="p.date">{{ p.date }}</time>
              <span class="blog-tag">{{ t(`blog.categories.${p.category}`) }}</span>
            </div>
            <div class="min-w-0">
              <h2 class="blog-row-title">{{ p.title }}</h2>
              <p class="blog-row-desc">{{ p.description }}</p>
            </div>
          </NuxtLink>
        </li>
      </ul>
    </main>
    <SiteFooter />
  </div>
</template>
