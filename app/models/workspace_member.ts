import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import SuperBaseModel from './super_base.js'
import User from './user.js'
import Workspace from './workspace.js'

export type WorkspaceRole = 'owner' | 'writer' | 'member'

export default class WorkspaceMember extends SuperBaseModel {
  static table = 'workspace_members'

  @column({ isPrimary: true })
  declare id: string

  @column() declare workspaceId: string

  @column() declare userId: string

  @column() declare role: WorkspaceRole

  /**
   * Allowed admin page keys for this member (only used for admin workspaces).
   * Stored as JSON text in DB.
   */
  @column({
    prepare: (value: string[] | null) => (Array.isArray(value) ? JSON.stringify(value) : null),
    consume: (value: unknown) => {
      if (typeof value !== 'string' || !value) return null
      try {
        const parsed = JSON.parse(value)
        if (!Array.isArray(parsed)) return null
        return parsed.filter((v) => typeof v === 'string')
      } catch {
        return null
      }
    },
  })
  declare pages: string[] | null

  @belongsTo(() => Workspace)
  declare workspace: BelongsTo<typeof Workspace>

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>
}
