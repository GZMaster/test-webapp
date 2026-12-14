import { createHash } from 'node:crypto'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { appUrl } from '#emails/global'
import User from '#models/user'
import Workspace from '#models/workspace'
import WorkspaceInvitation from '#models/workspace_invitation'
import WorkspaceMember from '#models/workspace_member'
import { generateShortId } from '#services/app.functions'
import mailer from '#services/email_service'
import notificationService from '#services/notification_service'
import { getWorkspaceMembershipRole, listUserWorkspaces } from '#services/workspace_service'
import { parseUserAgent } from '#utils/user_agent_parser'
import {
  acceptTeamInviteAuthedValidator,
  acceptTeamInviteGuestValidator,
  inviteToTeamValidator,
  inviteToWorkspacesValidator,
} from '#validators/team'

function hashInviteToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export default class TeamInvitationsController {
  /** List pending invitations for a workspace. */
  async index({ auth, request, response }: HttpContext) {
    const user = auth.getUserOrFail()

    const workspaceId = request.param('teamId')
    const params = await request.paginationQs()

    await Workspace.findOrFail(workspaceId)
    const isMember = await WorkspaceMember.query()
      .where('workspace_id', workspaceId)
      .where('user_id', user.id)
      .first()
    if (!isMember) {
      return response.forbidden({ error: 'You do not have access to this workspace.' })
    }

    const pendingInvitations = await WorkspaceInvitation.query()
      .where('workspace_id', workspaceId)
      .whereNull('accepted_at')
      .if(params.search?.length && params.search.length > 0, (q) => {
        q.whereILike('email', `%${params.search}%`)
      })
      .preload('invitedBy')
      .orderBy('created_at', 'desc')

    return response.ok(pendingInvitations)
  }

  async joinPage({ auth, inertia, request }: HttpContext) {
    const token = request.qs().token

    if (!token || typeof token !== 'string') {
      return inertia.render('teams/join', {
        invitation: null,
        error: 'Invite token is required.',
      })
    }

    const tokenHash = hashInviteToken(token)
    const now = DateTime.now()

    const invitation = await WorkspaceInvitation.query()
      .where('token_hash', tokenHash)
      .preload('workspace')
      .preload('invitedBy')
      .first()

    if (!invitation) {
      return inertia.render('teams/join', {
        invitation: null,
        error: 'This invite link is invalid.',
      })
    }

    if (invitation.acceptedAt) {
      return inertia.render('teams/join', {
        invitation: null,
        error: 'This invite has already been accepted.',
      })
    }

    if (invitation.expiresAt.toMillis() < now.toMillis()) {
      return inertia.render('teams/join', {
        invitation: null,
        error: 'This invite link has expired.',
      })
    }

    const existingUser = await User.findBy('email', invitation.email)
    const authedUser = auth.user
    const isAuthedAsInvitee = Boolean(authedUser && authedUser.email === invitation.email)

    return inertia.render('teams/join', {
      invitation: {
        email: invitation.email,
        teamName: invitation.workspace.name,
        inviterName: invitation.invitedBy?.fullName || invitation.invitedBy?.email || 'Someone',
        role: invitation.role,
        invitedUserRole: invitation.invitedUserRole,
        teamKind: 'user',
        pages: invitation.pages ?? null,
      },
      token,
      hasAccount: Boolean(existingUser),
      isAuthed: auth.isAuthenticated,
      isAuthedAsInvitee,
    })
  }

  async invite({ auth, request, response, now, logger }: HttpContext) {
    const user = auth.getUserOrFail()

    const {
      email,
      role,
      canWrite,
      pages: pagesPayload,
    } = await request.validateUsing(inviteToTeamValidator)

    if (!user.emailVerified) {
      return response.forbidden({
        error: 'Please verify your email address before inviting others.',
      })
    }

    const workspaceId = request.param('teamId')
    const workspace = await Workspace.findOrFail(workspaceId)
    const inviterRole = await getWorkspaceMembershipRole(user.id, workspaceId)

    if (!inviterRole || !['owner', 'writer'].includes(inviterRole)) {
      return response.forbidden({
        error: 'You do not have permission to invite members to this workspace.',
      })
    }

    const normalizedEmail = email.toLowerCase().trim()

    const resolvedPages: string[] | null = null

    const existingUser = await User.findBy('email', normalizedEmail)
    if (existingUser) {
      const existingMember = await WorkspaceMember.query()
        .where('workspace_id', workspaceId)
        .where('user_id', existingUser.id)
        .first()

      if (existingMember) {
        return response.conflict({ error: 'That user is already a member of this workspace.' })
      }
    }

    const nowSql = now.toSQL()
    if (!nowSql) {
      return response.internalServerError({
        error: 'Unable to process invite right now. Please try again.',
      })
    }

    const existingInvite = await WorkspaceInvitation.query()
      .where('workspace_id', workspaceId)
      .where('email', normalizedEmail)
      .whereNull('accepted_at')
      .where('expires_at', '>', nowSql)
      .first()

    if (existingInvite) {
      return response.ok({ message: 'An active invite has already been sent to this email.' })
    }

    const token = generateShortId(48)
    const tokenHash = hashInviteToken(token)
    const expiresAt = DateTime.now().plus({ days: 7 })

    const trx = await db.transaction()

    try {
      const invitation = await WorkspaceInvitation.create(
        {
          workspaceId: workspace.id,
          email: normalizedEmail,
          role: role ?? (canWrite ? 'writer' : 'member'),
          invitedUserRole: 'normal_user',
          pages: resolvedPages,
          tokenHash,
          invitedByUserId: user.id,
          expiresAt,
          acceptedAt: null,
          acceptedByUserId: null,
        },
        { client: trx },
      )

      await trx.commit()

      const joinUrl = `${appUrl}/join?token=${token}`
      await mailer.send({
        type: 'team-invite',
        data: {
          email: normalizedEmail,
          inviterName: user.fullName || user.email,
          teamName: workspace.name,
          url: joinUrl,
        },
      })

      logger.info('Workspace invite sent', {
        workspaceId: workspace.id,
        email: normalizedEmail,
        invitationId: invitation.id,
      })

      return response.created({ message: 'Invite sent successfully.' })
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  async inviteToWorkspaces({ auth, request, response, now, logger }: HttpContext) {
    const user = auth.getUserOrFail()

    const { email, canWrite, grantAllAccessible, workspaceIds } = await request.validateUsing(
      inviteToWorkspacesValidator,
    )

    if (!user.emailVerified) {
      return response.forbidden({
        error: 'Please verify your email address before inviting others.',
      })
    }

    const normalizedEmail = email.toLowerCase().trim()
    const accessibleWorkspaces = await listUserWorkspaces(user.id)

    const selectedWorkspaceIds = (() => {
      if (grantAllAccessible) return accessibleWorkspaces.map((workspace) => workspace.id)
      const picked = Array.isArray(workspaceIds) ? workspaceIds : []
      return Array.from(new Set(picked)).filter((id) =>
        accessibleWorkspaces.some((workspace) => workspace.id === id),
      )
    })()

    if (!selectedWorkspaceIds.length) {
      return response.badRequest({ error: 'Select at least one workspace.' })
    }

    const invitableWorkspaceIds: string[] = []
    for (const workspaceId of selectedWorkspaceIds) {
      const inviterRole = await getWorkspaceMembershipRole(user.id, workspaceId)
      if (inviterRole && ['owner', 'writer'].includes(inviterRole)) {
        invitableWorkspaceIds.push(workspaceId)
      }
    }

    if (!invitableWorkspaceIds.length) {
      return response.forbidden({
        error: 'You do not have permission to invite into those workspaces.',
      })
    }

    const existingUser = await User.findBy('email', normalizedEmail)
    if (existingUser) {
      for (const workspaceId of invitableWorkspaceIds) {
        const existingMember = await WorkspaceMember.query()
          .where('workspace_id', workspaceId)
          .where('user_id', existingUser.id)
          .first()

        if (existingMember) {
          return response.conflict({
            error: 'That user is already in one of the selected workspaces.',
          })
        }
      }
    }

    const nowSql = now.toSQL()
    if (!nowSql) {
      return response.internalServerError({
        error: 'Unable to process invite right now. Please try again.',
      })
    }

    const token = generateShortId(48)
    const tokenHash = hashInviteToken(token)
    const expiresAt = DateTime.now().plus({ days: 7 })
    const trx = await db.transaction()

    try {
      for (const workspaceId of invitableWorkspaceIds) {
        const existingInvite = await WorkspaceInvitation.query({ client: trx })
          .where('workspace_id', workspaceId)
          .where('email', normalizedEmail)
          .whereNull('accepted_at')
          .where('expires_at', '>', nowSql)
          .first()

        if (existingInvite) continue

        await WorkspaceInvitation.create(
          {
            workspaceId: workspaceId,
            email: normalizedEmail,
            role: canWrite ? 'writer' : 'member',
            invitedUserRole: 'normal_user',
            pages: null,
            tokenHash,
            invitedByUserId: user.id,
            expiresAt,
            acceptedAt: null,
            acceptedByUserId: null,
          },
          { client: trx },
        )
      }

      await trx.commit()

      const firstWorkspace = accessibleWorkspaces.find(
        (workspace) => workspace.id === invitableWorkspaceIds[0],
      )
      const joinUrl = `${appUrl}/join?token=${token}`
      await mailer.send({
        type: 'team-invite',
        data: {
          email: normalizedEmail,
          inviterName: user.fullName || user.email,
          teamName: firstWorkspace?.name ?? 'workspace',
          url: joinUrl,
        },
      })

      logger.info('Workspace invite sent', {
        workspaceCount: invitableWorkspaceIds.length,
        email: normalizedEmail,
      })

      return response.created({ message: 'Invite sent successfully.' })
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  async accept({ auth, request, response, session, now }: HttpContext) {
    const isAuthed = auth.isAuthenticated
    const trx = await db.transaction()

    try {
      if (isAuthed) {
        const user = auth.getUserOrFail()

        const { token } = await request.validateUsing(acceptTeamInviteAuthedValidator)

        const invitation = await WorkspaceInvitation.query({ client: trx })
          .where('token_hash', hashInviteToken(token))
          .whereNull('accepted_at')
          .preload('workspace')
          .preload('invitedBy')
          .first()

        if (!invitation) {
          await trx.rollback()
          return response.badRequest({ error: 'Invite is invalid or has already been used.' })
        }

        if (invitation.expiresAt.toMillis() < DateTime.now().toMillis()) {
          await trx.rollback()
          return response.badRequest({ error: 'Invite has expired.' })
        }

        if (user.email !== invitation.email) {
          await trx.rollback()
          return response.forbidden({
            error: 'You must be logged in with the invited email address.',
          })
        }

        const invitations = await WorkspaceInvitation.query({ client: trx })
          .where('token_hash', hashInviteToken(token))
          .where('email', invitation.email)
          .whereNull('accepted_at')
          .preload('workspace')

        for (const inviteRecord of invitations) {
          const isExpired = inviteRecord.expiresAt.toMillis() < DateTime.now().toMillis()
          if (isExpired) continue

          const existingMember = await WorkspaceMember.query({ client: trx })
            .where('workspace_id', inviteRecord.workspaceId)
            .where('user_id', user.id)
            .first()

          if (!existingMember) {
            await WorkspaceMember.create(
              {
                workspaceId: inviteRecord.workspaceId,
                userId: user.id,
                role: inviteRecord.role,
                pages: inviteRecord.pages ?? null,
              },
              { client: trx },
            )
          }

          await inviteRecord.merge({ acceptedAt: now, acceptedByUserId: user.id }).save()
        }
        await trx.commit()

        // Notify inviter (email + in-app)
        if (invitation.invitedByUserId) {
          await notificationService.push({
            userId: invitation.invitedByUserId,
            title: 'Workspace invite accepted',
            message: `${user.fullName || user.email} joined ${invitation.workspace.name}`,
            type: 'success',
          })
        }

        if (invitation.invitedBy?.email) {
          await mailer.send({
            type: 'team-joined',
            data: {
              email: invitation.invitedBy.email,
              inviterName: invitation.invitedBy.fullName || invitation.invitedBy.email,
              teamName: invitation.workspace.name,
              joinedUserEmail: user.email,
              joinedUserName: user.fullName || user.email,
            },
          })
        }

        return response.ok({
          message: 'You have joined the workspace.',
          redirectTo: '/dashboard',
        })
      }

      // Guest flow: create account + accept invite
      const { token, fullName, password } = await request.validateUsing(
        acceptTeamInviteGuestValidator,
      )

      const invitation = await WorkspaceInvitation.query({ client: trx })
        .where('token_hash', hashInviteToken(token))
        .whereNull('accepted_at')
        .preload('workspace')
        .preload('invitedBy')
        .first()

      if (!invitation) {
        await trx.rollback()
        return response.badRequest({ error: 'Invite is invalid or has already been used.' })
      }

      if (invitation.expiresAt.toMillis() < DateTime.now().toMillis()) {
        await trx.rollback()
        return response.badRequest({ error: 'Invite has expired.' })
      }

      const existingUser = await User.query({ client: trx })
        .where('email', invitation.email)
        .first()
      if (existingUser) {
        await trx.rollback()
        return response.conflict({
          error: 'An account with this email already exists. Please log in to accept the invite.',
        })
      }

      const newUser = await User.create(
        {
          fullName,
          email: invitation.email,
          password,
          emailVerified: true,
          emailVerifiedAt: now,
          token: null,
          role: invitation.invitedUserRole,
        },
        { client: trx },
      )

      const invitations = await WorkspaceInvitation.query({ client: trx })
        .where('token_hash', hashInviteToken(token))
        .where('email', invitation.email)
        .whereNull('accepted_at')

      for (const inviteRecord of invitations) {
        const isExpired = inviteRecord.expiresAt.toMillis() < DateTime.now().toMillis()
        if (isExpired) continue

        await WorkspaceMember.create(
          {
            workspaceId: inviteRecord.workspaceId,
            userId: newUser.id,
            role: inviteRecord.role,
            pages: inviteRecord.pages ?? null,
          },
          { client: trx },
        )

        await inviteRecord.merge({ acceptedAt: now, acceptedByUserId: newUser.id }).save()
      }
      await trx.commit()

      await auth.use('web').login(newUser)

      // Tag session for list/revoke (database store)
      await session.tag(String(newUser.id))
      const userAgent = request.header('user-agent') || null
      const { browser, os, deviceType } = parseUserAgent(userAgent)
      session.put('device', { browser, os, deviceType })
      session.put('ipAddress', request.ip() ?? null)

      // Notify inviter (email + in-app)
      if (invitation.invitedByUserId) {
        await notificationService.push({
          userId: invitation.invitedByUserId,
          title: 'Workspace invite accepted',
          message: `${newUser.fullName || newUser.email} joined ${invitation.workspace.name}`,
          type: 'success',
        })
      }

      if (invitation.invitedBy?.email) {
        await mailer.send({
          type: 'team-joined',
          data: {
            email: invitation.invitedBy.email,
            inviterName: invitation.invitedBy.fullName || invitation.invitedBy.email,
            teamName: invitation.workspace.name,
            joinedUserEmail: newUser.email,
            joinedUserName: newUser.fullName || newUser.email,
          },
        })
      }

      return response.ok({
        message: 'Account created and workspace access granted successfully.',
        redirectTo: '/dashboard',
      })
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }
}
