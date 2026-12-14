import type { PageKey } from '#utils/page_access'

/**
 * Returns the allowed page keys for a manager user.
 * - `null` = unrestricted (full access)
 * - `PageKey[]` = restricted to these areas
 *
 * No longer uses workspace membership; all admin users have full access.
 */
export async function getPageAccessForUser(_userId: string): Promise<PageKey[] | null> {
  return null
}

export const getAdminPageAccessForUser = getPageAccessForUser
