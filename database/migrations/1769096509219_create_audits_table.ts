import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'audits'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()

      table.text('user_type').nullable()
      table.string('user_id').nullable()

      table.text('event').notNullable().index()

      table.text('auditable_type').notNullable()
      table.string('auditable_id').notNullable()

      table.jsonb('old_values').nullable()
      table.jsonb('new_values').nullable()

      table.jsonb('metadata').nullable()

      table.timestamp('created_at').index()
      table.timestamp('updated_at')

      table.index(['auditable_type', 'auditable_id'])
      table.index(['user_type', 'user_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
