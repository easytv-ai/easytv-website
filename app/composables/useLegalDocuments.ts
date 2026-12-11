import { buildLegalDocuments } from '#legal'

/** 和创作台同一套三份协议，跟着官网当前语言切换。 */
export function useLegalDocuments() {
  const { locale } = useI18n()
  const config = useRuntimeConfig()

  return computed(() =>
    buildLegalDocuments(
      String(config.public.contactEmail || ''),
      'EasyTV',
      locale.value,
    ),
  )
}

export const LEGAL_KINDS = ['terms', 'privacy', 'ai-guidelines'] as const
export type LegalKind = (typeof LEGAL_KINDS)[number]

export function isLegalKind(value: string): value is LegalKind {
  return (LEGAL_KINDS as readonly string[]).includes(value)
}
