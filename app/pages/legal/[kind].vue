<script setup lang="ts">
definePageMeta({
  validate: route => ['terms', 'privacy', 'ai-guidelines'].includes(String(route.params.kind || '')),
})

const route = useRoute()
const { t } = useI18n()
const localePath = useLocalePath()
const docs = useLegalDocuments()

const kind = computed(() => String(route.params.kind || ''))

const document = computed(() => {
  if (kind.value === 'privacy')
    return docs.value.privacyDocument
  if (kind.value === 'ai-guidelines')
    return docs.value.aiGuidelinesDocument
  return docs.value.termsDocument
})

useSeoMeta({
  title: () => `${document.value.title} · EasyTV`,
  description: () => document.value.intro[0] || document.value.title,
  ogTitle: () => document.value.title,
  ogDescription: () => document.value.intro[0] || document.value.title,
})
</script>

<template>
  <div>
    <SiteInnerHeader :crumb="document.title" :crumb-to="`/legal/${kind}`" />
    <main class="container-x pb-24">
      <article class="legal-page mx-auto max-w-3xl py-14 sm:py-20">
        <nav class="mb-8 flex flex-wrap gap-x-4 gap-y-2 text-sm" style="color: var(--fg-3)">
          <NuxtLink :to="localePath('/legal/terms')" :class="{ 'legal-nav--on': kind === 'terms' }">{{ t('footer.links.terms') }}</NuxtLink>
          <NuxtLink :to="localePath('/legal/privacy')" :class="{ 'legal-nav--on': kind === 'privacy' }">{{ t('footer.links.privacy') }}</NuxtLink>
          <NuxtLink :to="localePath('/legal/ai-guidelines')" :class="{ 'legal-nav--on': kind === 'ai-guidelines' }">{{ t('footer.links.ai') }}</NuxtLink>
        </nav>
        <h1 class="h-display">{{ document.title }}</h1>
        <p class="mt-3 text-sm" style="color: var(--fg-3)">{{ t('legal.updated') }}{{ document.updatedAt }}</p>
        <div v-if="document.intro.length" class="legal-body mt-8 space-y-3">
          <p v-for="(paragraph, index) in document.intro" :key="`intro-${index}`">{{ paragraph }}</p>
        </div>
        <section
          v-for="(section, sectionIndex) in document.sections"
          :key="`${section.title}-${sectionIndex}`"
          class="legal-section"
        >
          <h2>{{ section.title }}</h2>
          <p v-for="(paragraph, index) in section.paragraphs || []" :key="`${sectionIndex}-p-${index}`">{{ paragraph }}</p>
          <ul v-if="section.items?.length">
            <li v-for="(item, index) in section.items" :key="`${sectionIndex}-i-${index}`">{{ item }}</li>
          </ul>
          <div v-for="(subsection, subIndex) in section.subsections || []" :key="`${sectionIndex}-sub-${subIndex}`" class="legal-sub">
            <h3>{{ subsection.title }}</h3>
            <p v-for="(paragraph, index) in subsection.paragraphs || []" :key="`${sectionIndex}-sub-${subIndex}-p-${index}`">{{ paragraph }}</p>
            <ul v-if="subsection.items?.length">
              <li v-for="(item, index) in subsection.items" :key="`${sectionIndex}-sub-${subIndex}-i-${index}`">{{ item }}</li>
            </ul>
          </div>
        </section>
      </article>
    </main>
    <SiteFooter />
  </div>
</template>
