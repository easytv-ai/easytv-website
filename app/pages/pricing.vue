<script setup lang="ts">
import { HOSTED_MEMBERSHIP_TIERS, HOSTED_POINTS_PACKS } from '~/utils/hosted-pricing'

const { t } = useI18n()
const localePath = useLocalePath()
const links = useSiteLinks()

useSeoMeta({
  title: () => `${t('pricing.title')} · EasyTV`,
  description: () => t('pricing.subtitle'),
  ogTitle: () => t('pricing.title'),
  ogDescription: () => t('pricing.subtitle'),
})

const studioPricing = computed(() => {
  const base = String(links.demo || '').replace(/\/$/, '')
  return `${base}/pricing`
})
</script>

<template>
  <div>
    <SiteInnerHeader :crumb="t('nav.pricing')" crumb-to="/pricing" />
    <main class="container-x pb-24">
      <section class="py-14 sm:py-20">
        <span class="eyebrow">{{ t('pricing.eyebrow') }}</span>
        <h1 class="h-display mt-6">{{ t('pricing.title') }}</h1>
        <p class="lead mt-5 max-w-2xl">{{ t('pricing.subtitle') }}</p>
        <div class="mt-8 flex flex-wrap items-center gap-3">
          <a :href="studioPricing" target="_blank" rel="noopener" class="btn btn-primary">
            {{ t('pricing.cta') }}
            <svg class="nav-ext" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5 8.5 3.5M4.5 3.5h4v4" /></svg>
          </a>
          <NuxtLink :to="localePath('/docs/billing')" class="btn btn-ghost">{{ t('pricing.docs') }}</NuxtLink>
        </div>
        <p class="mt-4 text-sm" style="color: var(--fg-3)">{{ t('pricing.note') }}</p>
      </section>

      <section class="price-grid">
        <article
          v-for="tier in HOSTED_MEMBERSHIP_TIERS"
          :key="tier.id"
          class="price-card"
          :class="{ 'price-card--featured': tier.featured }"
        >
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-lg font-semibold">{{ t(`pricing.tiers.${tier.id}`) }}</h2>
            <span v-if="tier.featured" class="price-badge">{{ t('pricing.featured') }}</span>
          </div>
          <p class="price-amount mt-4">
            <span class="price-origin">¥{{ tier.monthlyOrigin }}</span>
            <span class="text-3xl font-semibold tracking-tight">¥{{ tier.monthlyPrice }}</span>
            <span class="text-sm font-medium" style="color: var(--fg-3)">{{ t('pricing.month') }}</span>
          </p>
          <ul class="mt-5 space-y-2 text-sm" style="color: var(--fg-2)">
            <li>{{ t('pricing.points', { n: tier.monthlyPoints }) }}</li>
            <li>{{ t('pricing.concurrent', { n: tier.concurrent }) }}</li>
            <li>{{ t('pricing.storage', { n: tier.storage }) }}</li>
          </ul>
        </article>
      </section>

      <section class="mt-16">
        <h2 class="h-section">{{ t('pricing.packs_title') }}</h2>
        <p class="mt-3 max-w-2xl text-[15px] leading-relaxed" style="color: var(--fg-2)">{{ t('pricing.packs_desc') }}</p>
        <div class="price-pack-grid mt-8">
          <article v-for="pack in HOSTED_POINTS_PACKS" :key="pack.id" class="price-pack">
            <div class="text-base font-semibold">{{ t('pricing.pack_points', { n: pack.points }) }}</div>
            <div class="mt-1 text-sm" style="color: var(--fg-3)">{{ t('pricing.pack_days', { n: pack.days }) }}</div>
            <p class="mt-4 text-sm">
              <span class="price-origin">¥{{ pack.origin }}</span>
              <span class="font-semibold">{{ t('pricing.member_price', { n: pack.memberPrice }) }}</span>
            </p>
          </article>
        </div>
      </section>

      <section class="mt-16 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 class="h-section">{{ t('pricing.how_title') }}</h2>
          <ul class="mt-6 space-y-3">
            <li v-for="i in 3" :key="i" class="flex gap-3 text-[15px] leading-relaxed" style="color: var(--fg-2)">
              <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style="background: var(--accent)" />
              <span>{{ t(`pricing.how_${i}`) }}</span>
            </li>
          </ul>
        </div>
        <div>
          <h2 class="h-section">{{ t('pricing.selfhost_title') }}</h2>
          <p class="mt-6 text-[15px] leading-relaxed" style="color: var(--fg-2)">{{ t('pricing.selfhost') }}</p>
        </div>
      </section>
    </main>
    <SiteFooter />
  </div>
</template>
