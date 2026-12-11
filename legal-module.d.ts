declare module '#legal' {
  export function buildLegalDocuments(
    contactEmail: string,
    siteName?: string,
    locale?: string,
  ): import('./app/content/legal/types').LegalDocuments
}
