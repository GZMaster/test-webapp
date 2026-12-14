import type { Authenticators } from '@adonisjs/auth/types'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

/**
 * Auth middleware is used authenticate HTTP requests and deny
 * access to unauthenticated users. Redirects to login with a
 * `redirect` query param so the user can be sent back after login.
 */
export default class AuthMiddleware {
  /**
   * The URL to redirect to, when authentication fails
   */
  redirectTo = '/login'

  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: {
      guards?: (keyof Authenticators)[]
    } = {},
  ) {
    try {
      await ctx.auth.authenticateUsing(options.guards, { loginRoute: this.redirectTo })
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status
      const isUnauthorized = status === 401
      const fullUrl = ctx.request.url(true) || '/'
      const { pathname, search } = new URL(fullUrl, 'http://_')
      const isApiRequest =
        pathname.startsWith('/api/') || ctx.request.accepts(['html', 'json']) === 'json'

      if (isUnauthorized && !isApiRequest && !pathname.startsWith(this.redirectTo)) {
        const intended = search ? `${pathname}${search}` : pathname
        return ctx.response.redirect(`${this.redirectTo}?redirect=${encodeURIComponent(intended)}`)
      }
      throw err
    }

    return next()
  }
}
