import { compose } from '@adonisjs/core/helpers'
import { belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { Auditable } from '@stouder-io/adonis-auditing'
import type { DateTime } from 'luxon'
import SuperBaseModel from './super_base.js'
import User from './user.js'
import WorkspaceInvitation from './workspace_invitation.js'
import WorkspaceMember from './workspace_member.js'

export default class Workspace extends compose(SuperBaseModel, Auditable) {
  static table = 'workspaces'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare name: string

  @column()
  declare createdByUserId: string

  @belongsTo(() => User, { foreignKey: 'createdByUserId' })
  declare createdBy: BelongsTo<typeof User>

  @hasMany(() => WorkspaceMember)
  declare members: HasMany<typeof WorkspaceMember>

  @hasMany(() => WorkspaceInvitation)
  declare invitations: HasMany<typeof WorkspaceInvitation>
}
