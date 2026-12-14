import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'notifications'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.string('id').defaultTo(this.raw('nanoid()')).primary().unique().notNullable()
      table.string('user_id').references('id').inTable('users').onDelete('CASCADE')
      table.string('title').notNullable()
      table.text('message').notNullable()
      table.string('type').notNullable().defaultTo('info').index() // info, success, warning, error
      table.boolean('read').defaultTo(false)
      table.timestamp('read_at').nullable()
      table.json('actions').nullable() // Array of action buttons
      table.json('data').nullable() // Additional metadata
      table.timestamp('created_at').index()
      table.timestamp('updated_at')

      table.index(['user_id', 'read'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
