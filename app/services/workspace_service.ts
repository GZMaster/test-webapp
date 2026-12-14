import Workspace from '#models/workspace'
import WorkspaceMember from '#models/workspace_member'

const ACTIVE_WORKSPACE_SESSION_KEY = 'activeWorkspaceId'

export async function listUserWorkspaces(userId: string) {
  return Workspace.query()
    .whereIn('id', WorkspaceMember.query().select('workspace_id').where('user_id', userId))
    .orderBy('created_at', 'asc')
}

export async function userHasAnyWorkspace(userId: string) {
  const membership = await WorkspaceMember.query().where('user_id', userId).first()
  return Boolean(membership)
}

export async function isWorkspaceMember(userId: string, workspaceId: string) {
  const membership = await WorkspaceMember.query()
    .where('workspace_id', workspaceId)
    .where('user_id', userId)
    .first()

  return Boolean(membership)
}

export async function getWorkspaceMembershipRole(userId: string, workspaceId: string) {
  const membership = await WorkspaceMember.query()
    .where('workspace_id', workspaceId)
    .where('user_id', userId)
    .first()

  return membership?.role ?? null
}

export async function resolveActiveWorkspaceId(
  userId: string,
  sessionWorkspaceId?: string | null,
): Promise<string | null> {
  const workspaces = await listUserWorkspaces(userId)
  if (!workspaces.length) return null

  if (sessionWorkspaceId && workspaces.some((workspace) => workspace.id === sessionWorkspaceId)) {
    return sessionWorkspaceId
  }

  return workspaces[0].id
}

export function getActiveWorkspaceSessionKey() {
  return ACTIVE_WORKSPACE_SESSION_KEY
}
