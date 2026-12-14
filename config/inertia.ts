import app from '@adonisjs/core/services/app'
import { defineConfig } from '@adonisjs/inertia'
import type { InferSharedProps } from '@adonisjs/inertia/types'
import { getPageAccessForUser } from '#services/page_access_service'
import {
  getActiveWorkspaceSessionKey,
  listUserWorkspaces,
  resolveActiveWorkspaceId,
  userHasAnyWorkspace,
} from '#services/workspace_service'
import env from '#start/env'

const inertiaConfig = defineConfig({
  /**
   * Path to the Edge view that will be used as the root view for Inertia responses
   */
  rootView: 'inertia_layout',

  /**
   * Data that should be shared with all rendered pages
   */
  sharedData: {
    user: (ctx) => ctx.inertia.always(() => ctx.auth?.user),
    pageAccess: (ctx) =>
      ctx.inertia.always(async () => {
        const user = ctx.auth?.user as { id?: string; role?: string } | undefined
        if (!user?.id) return null
        return await getPageAccessForUser(user.id)
      }),
    workspaces: (ctx) =>
      ctx.inertia.always(async () => {
        const user = ctx.auth?.user as { id?: string } | undefined
        if (!user?.id) return []

        const workspaces = await listUserWorkspaces(user.id)
        return workspaces.map((workspace) => ({ id: workspace.id, name: workspace.name }))
      }),
    activeWorkspaceId: (ctx) =>
      ctx.inertia.always(async () => {
        const user = ctx.auth?.user as { id?: string } | undefined
        if (!user?.id) return null

        const sessionWorkspaceId = ctx.session?.get(getActiveWorkspaceSessionKey())
        return resolveActiveWorkspaceId(
          user.id,
          typeof sessionWorkspaceId === 'string' ? sessionWorkspaceId : null,
        )
      }),
    needsWorkspaceOnboarding: (ctx) =>
      ctx.inertia.always(async () => {
        const user = ctx.auth?.user as { id?: string } | undefined
        if (!user?.id) return false
        return !(await userHasAnyWorkspace(user.id))
      }),
    nodeEnv: () => env.get('NODE_ENV'),
    params: (ctx) => ctx.request.params(),
    errors: (ctx) => ctx.session?.flashMessages.get('errors'),
    qs: async (ctx) => ({
      ...ctx.request.qs(),
      ...(app.inTest ? {} : await ctx.request?.paginationQs()),
    }),
    isLoggedIn: (ctx) => ctx.inertia.always(() => ctx.auth?.isAuthenticated ?? false),
  },

  /**
   * Options for the server-side rendering
   */
  ssr: {
    enabled: false,
    entrypoint: 'inertia/app/ssr.tsx',
  },
})

export default inertiaConfig

declare module '@adonisjs/inertia/types' {
  export interface SharedProps extends InferSharedProps<typeof inertiaConfig> {}
}
