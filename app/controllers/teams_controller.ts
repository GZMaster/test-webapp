import type { HttpContext } from '@adonisjs/core/http'
import Workspace from '#models/workspace'
import WorkspaceMember from '#models/workspace_member'
import {
  getActiveWorkspaceSessionKey,
  isWorkspaceMember,
  resolveActiveWorkspaceId,
} from '#services/workspace_service'
import { createTeamValidator } from '#validators/team'

export default class TeamsController {
  async index({ auth, response }: HttpContext) {
    const user = auth.getUserOrFail()

    const workspaces = await Workspace.query()
      .whereIn('id', WorkspaceMember.query().select('workspace_id').where('user_id', user.id))
      .orderBy('created_at', 'desc')

    return response.ok({ data: { teams: workspaces } })
  }

  async store({ auth, request, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const body = await request.validateUsing(createTeamValidator)

    if (!user.emailVerified) {
      return response.forbidden({
        error: 'Please verify your email address before creating a team.',
      })
    }
    const workspace = await Workspace.create({
      name: body.name,
      createdByUserId: user.id,
    })

    await WorkspaceMember.create({
      workspaceId: workspace.id,
      userId: user.id,
      role: 'owner',
      pages: null,
    })

    return response.created({
      message: 'Workspace created successfully',
      data: { team: workspace },
    })
  }

  async onboardingPage({ auth, inertia, response }: HttpContext) {
    const user = auth.getUserOrFail()

    const activeWorkspaceId = await resolveActiveWorkspaceId(user.id)
    if (activeWorkspaceId) {
      return response.redirect('/dashboard')
    }

    return inertia.render('workspaces/onboarding')
  }

  async switchActive({ auth, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const workspaceId = String(request.input('workspaceId') || '').trim()

    if (!workspaceId) {
      return response.badRequest({ error: 'Workspace is required.' })
    }

    const isMember = await isWorkspaceMember(user.id, workspaceId)
    if (!isMember) {
      return response.forbidden({ error: 'You do not have access to this workspace.' })
    }

    session.put(getActiveWorkspaceSessionKey(), workspaceId)
    return response.ok({ message: 'Workspace switched.' })
  }

  async members({ auth, request, response }: HttpContext) {
    const user = auth.getUserOrFail()

    const workspaceId = request.param('teamId')
    const params = await request.paginationQs()
    const search = params.search?.trim() || ''

    const workspace = await Workspace.findOrFail(workspaceId)
    const canAccess = await this.canAccessWorkspaceMembers(workspace.id, user.id)
    if (!canAccess) {
      return response.forbidden({ error: 'You do not have access to this workspace.' })
    }

    const members = await WorkspaceMember.query()
      .where('workspace_id', workspaceId)
      .if(search.length > 0, (q) => {
        q.whereHas('user', (uq) => {
          uq.whereILike('email', `%${search}%`).orWhereILike('full_name', `%${search}%`)
        })
      })
      .preload('user')
      .orderBy('created_at', 'asc')
      .paginate(params.page ?? 1, params.perPage ?? 10)

    return response.ok(members)
  }

  private async canAccessWorkspaceMembers(workspaceId: string, userId: string) {
    const membership = await WorkspaceMember.query()
      .where('workspace_id', workspaceId)
      .where('user_id', userId)
      .first()

    return Boolean(membership)
  }
}
