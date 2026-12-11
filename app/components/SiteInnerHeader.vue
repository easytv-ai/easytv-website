<script setup lang="ts">
/** 定价 / 协议等内页顶栏：回首页、当前页名、文档、语言与主题。 */
const props = defineProps<{
  crumb: string
  crumbTo?: string
}>()

const { t } = useI18n()
const localePath = useLocalePath()
const { isDark, toggle } = useTheme()
</script>

<template>
  <header class="sticky top-0 z-40 border-b backdrop-blur-md" style="border-color: var(--line-2); background: color-mix(in srgb, var(--bg) 78%, transparent)">
    <div class="container-x flex h-16 items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-2.5">
        <NuxtLink :to="localePath('/')" class="flex shrink-0 items-center gap-2.5" :aria-label="t('docs.home')">
          <SiteLogo class="h-7 w-7" />
          <span class="text-[15px] font-semibold tracking-tight">EasyTV</span>
        </NuxtLink>
        <span aria-hidden="true" style="color: var(--fg-3)">/</span>
        <NuxtLink
          v-if="props.crumbTo"
          :to="localePath(props.crumbTo)"
          class="truncate text-[15px] font-medium"
          style="color: var(--fg-2)"
        >
          {{ props.crumb }}
        </NuxtLink>
        <span v-else class="truncate text-[15px] font-medium" style="color: var(--fg-2)">{{ props.crumb }}</span>
      </div>
      <div class="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <NuxtLink :to="localePath('/pricing')" class="nav-link nav-link--wide">{{ t('nav.pricing') }}</NuxtLink>
        <NuxtLink :to="localePath('/docs')" class="nav-link nav-link--wide">{{ t('nav.docs') }}</NuxtLink>
        <LangSwitch compact />
        <button type="button" :aria-label="t('nav.theme')" class="nav-icon-btn" @click="toggle">
          <svg v-if="isDark" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4" /></svg>
          <svg v-else class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></svg>
        </button>
      </div>
    </div>
  </header>
</template>
