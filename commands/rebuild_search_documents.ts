import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import db from '@adonisjs/lucid/services/db'

interface SearchSourceConfig {
  sourceTable: string
  idColumn: string
  titleColumns: string[]
  subtitleColumns: string[]
}

const SEARCH_SOURCES: SearchSourceConfig[] = []

function quoteIdentifier(identifier: string) {
  return `"${identifier.replace(/"/g, '""')}"`
}

function coalesceColumns(columns: string[]) {
  if (columns.length === 0) return "''"
  return `coalesce(${columns.map((column) => quoteIdentifier(column)).join(', ')}, '')`
}

function buildInsertSelectQuery(source: SearchSourceConfig) {
  return `
    SELECT
      '${source.sourceTable}' AS source_table,
      ${quoteIdentifier(source.idColumn)} AS source_id,
      ${coalesceColumns(source.titleColumns)} AS title,
      ${coalesceColumns(source.subtitleColumns)} AS subtitle,
      coalesce(created_at, NOW()) AS created_at,
      coalesce(updated_at, NOW()) AS updated_at
    FROM ${quoteIdentifier(source.sourceTable)}
  `
}

export default class RebuildSearchDocuments extends BaseCommand {
  public static commandName = 'search:documents:rebuild'
  public static description = 'Rebuild unified search_documents records from source tables'

  static options: CommandOptions = {
    startApp: true,
  }

  public async run() {
    await db.transaction(async (trx) => {
      await trx.rawQuery('TRUNCATE TABLE search_documents RESTART IDENTITY')

      for (const source of SEARCH_SOURCES) {
        const selectQuery = buildInsertSelectQuery(source)
        await trx.rawQuery(`
          INSERT INTO search_documents (source_table, source_id, title, subtitle, created_at, updated_at)
          ${selectQuery}
        `)
      }
    })

    this.logger.success(
      `search_documents rebuilt successfully for ${SEARCH_SOURCES.map((s) => s.sourceTable).join(', ')}`,
    )
  }
}
