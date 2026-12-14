import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  public searchObjects: Record<string, string[]> = {
    users: ['fullName', 'email'],
  }

  public tables = Object.keys(this.searchObjects)

  public async up() {
    await this.db.transaction(async (trx) => {
      for (const table of this.tables) {
        const vectorName = `${table}_search`
        const indexName = `${table}_search_idx`
        const triggerName = `${table}_vector_update`
        const searchColumns = this.searchObjects[table].map((column) => `"${column}"`).join(', ')

        await trx.schema.table(table, (schemaTable) => {
          schemaTable.specificType(vectorName, 'tsvector')
        })

        trx.raw(` CREATE INDEX "${indexName}" ON "${table}" USING GIN ("${vectorName}")`)

        trx.raw(`
          CREATE TRIGGER "${triggerName}"
          BEFORE INSERT OR UPDATE ON "${table}"
          FOR EACH ROW EXECUTE PROCEDURE
          tsvector_update_trigger("${vectorName}", 'pg_catalog.english', ${searchColumns})
        `)
      }
    })
  }

  public async down() {
    await this.db.transaction(async (trx) => {
      for (const table of this.tables) {
        const vectorName = `${table}_search`
        const indexName = `${table}_search_idx`
        const triggerName = `${table}_vector_update`

        trx.raw(`DROP TRIGGER IF EXISTS "${triggerName}" ON "${table}"`)
        trx.raw(`DROP INDEX IF EXISTS "${indexName}"`)

        await trx.schema.table(table, (schemaTable) => {
          schemaTable.dropColumn(vectorName)
        })
      }
    })
  }
}
