/** 官方托管站参考价，和创作台 MEMBERSHIP_TIERS / POINTS_PACKS 对齐。下单以创作台为准。 */
export const HOSTED_MEMBERSHIP_TIERS = [
  { id: 'starter', featured: false, monthlyOrigin: 199, monthlyPrice: 129, monthlyPoints: 800, concurrent: 6, storage: '50 GB' },
  { id: 'creator', featured: true, monthlyOrigin: 399, monthlyPrice: 259, monthlyPoints: 1800, concurrent: 10, storage: '130 GB' },
  { id: 'pro', featured: false, monthlyOrigin: 999, monthlyPrice: 599, monthlyPoints: 5800, concurrent: 16, storage: '200 GB' },
  { id: 'flagship', featured: false, monthlyOrigin: 1999, monthlyPrice: 999, monthlyPoints: 15800, concurrent: 20, storage: '500 GB' },
] as const

export const HOSTED_POINTS_PACKS = [
  { id: 'p30', points: 600, days: 30, origin: 39, memberPrice: 26 },
  { id: 'p90', points: 1800, days: 90, origin: 99, memberPrice: 69 },
  { id: 'p365', points: 6000, days: 365, origin: 299, memberPrice: 199 },
  { id: 'p730', points: 20000, days: 730, origin: 799, memberPrice: 499 },
] as const
