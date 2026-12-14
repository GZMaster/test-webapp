export const PAGE_KEYS = ['dashboard', 'users'] as const

export type PageKey = (typeof PAGE_KEYS)[number]

export const PAGE_KEY_TO_PATH: Record<PageKey, string> = {
  dashboard: '/dashboard',
  users: '/users',
}

export function requiredPageKeyForPath(pathname: string): PageKey {
  const path = `/${String(pathname || '')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '')}`

  if (path === '/dashboard') return 'dashboard'
  if (path.startsWith('/users')) return 'users'
  if (path.startsWith('/teams')) return 'dashboard'

  return 'dashboard'
}

/** Legacy keys stored in DB; normalize to PageKey when reading */
export const LEGACY_KEY_TO_PAGE: Record<string, PageKey> = {
  admin_dashboard: 'dashboard',
  admin_users: 'users',
  admin_blog: 'dashboard',
  admin_teams: 'dashboard',
}

export function normalizePageKey(key: string): PageKey | null {
  if (PAGE_KEYS.includes(key as PageKey)) return key as PageKey
  return LEGACY_KEY_TO_PAGE[key] ?? null
}
