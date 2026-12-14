import vine from '@vinejs/vine'
import { PAGE_KEYS } from '#utils/page_access'

const email = vine.string().toLowerCase().trim().email()

export const createTeamValidator = vine.compile(
  vine.object({
    name: vine.string().trim().minLength(2).maxLength(255),
  }),
)

export const inviteToTeamValidator = vine.compile(
  vine.object({
    email,
    role: vine.enum(['owner', 'writer', 'member']).optional(),
    canWrite: vine.boolean().optional(),
    pages: vine.array(vine.enum(PAGE_KEYS)).optional(),
  }),
)

export const inviteToWorkspacesValidator = vine.compile(
  vine.object({
    email,
    canWrite: vine.boolean().optional(),
    grantAllAccessible: vine.boolean().optional(),
    workspaceIds: vine.array(vine.string().trim()).optional(),
  }),
)

export const acceptTeamInviteGuestValidator = vine.compile(
  vine.object({
    token: vine.string().trim(),
    fullName: vine.string().trim().minLength(2).maxLength(255),
    password: vine.string().minLength(8),
    confirmPassword: vine.string().confirmed({ confirmationField: 'password' }),
  }),
)

export const acceptTeamInviteAuthedValidator = vine.compile(
  vine.object({
    token: vine.string().trim(),
  }),
)
