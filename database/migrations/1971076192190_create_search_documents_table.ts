import { BaseSchema } from '@adonisjs/lucid/schema'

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

function coalesceColumns(columns: string[], prefix?: string) {
  if (columns.length === 0) return "''"
  const refs = columns.map((column) => {
    const base = quoteIdentifier(column)
    return prefix ? `${prefix}.${base}` : base
  })
  return `coalesce(${refs.join(', ')}, '')`
}

function upsertFunctionName(sourceTable: string) {
  return `sync_${sourceTable}_search_document_upsert`
}

function deleteFunctionName(sourceTable: string) {
  return `sync_${sourceTable}_search_document_delete`
}

function upsertTriggerName(sourceTable: string) {
  return `${sourceTable}_search_document_upsert`
}

function deleteTriggerName(sourceTable: string) {
  return `${sourceTable}_search_document_delete`
}

function createUpsertFunctionSQL(tableName: string, source: SearchSourceConfig) {
  return `
    CREATE OR REPLACE FUNCTION ${upsertFunctionName(source.sourceTable)}()
    RETURNS trigger AS $$
    BEGIN
      INSERT INTO ${tableName} (source_table, source_id, title, subtitle, created_at, updated_at)
      VALUES (
        '${source.sourceTable}',
        NEW.${quoteIdentifier(source.idColumn)},
        ${coalesceColumns(source.titleColumns, 'NEW')},
        ${coalesceColumns(source.subtitleColumns, 'NEW')},
        coalesce(NEW.created_at, NOW()),
        coalesce(NEW.updated_at, NOW())
      )
      ON CONFLICT (source_table, source_id)
      DO UPDATE SET
        title = EXCLUDED.title,
        subtitle = EXCLUDED.subtitle,
        updated_at = NOW();

      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `
}

function createDeleteFunctionSQL(tableName: string, source: SearchSourceConfig) {
  return `
    CREATE OR REPLACE FUNCTION ${deleteFunctionName(source.sourceTable)}()
    RETURNS trigger AS $$
    BEGIN
      DELETE FROM ${tableName}
      WHERE source_table = '${source.sourceTable}'
        AND source_id = OLD.${quoteIdentifier(source.idColumn)};
      RETURN OLD;
    END;
    $$ LANGUAGE plpgsql;
  `
}

function createUpsertTriggerSQL(source: SearchSourceConfig) {
  return `
    CREATE TRIGGER ${upsertTriggerName(source.sourceTable)}
    AFTER INSERT OR UPDATE ON ${quoteIdentifier(source.sourceTable)}
    FOR EACH ROW
    EXECUTE FUNCTION ${upsertFunctionName(source.sourceTable)}();
  `
}

function createDeleteTriggerSQL(source: SearchSourceConfig) {
  return `
    CREATE TRIGGER ${deleteTriggerName(source.sourceTable)}
    AFTER DELETE ON ${quoteIdentifier(source.sourceTable)}
    FOR EACH ROW
    EXECUTE FUNCTION ${deleteFunctionName(source.sourceTable)}();
  `
}

function backfillSQL(tableName: string, source: SearchSourceConfig) {
  return `
    INSERT INTO ${tableName} (source_table, source_id, title, subtitle, created_at, updated_at)
    SELECT
      '${source.sourceTable}',
      ${quoteIdentifier(source.idColumn)},
      ${coalesceColumns(source.titleColumns)},
      ${coalesceColumns(source.subtitleColumns)},
      coalesce(created_at, NOW()),
      coalesce(updated_at, NOW())
    FROM ${quoteIdentifier(source.sourceTable)}
    ON CONFLICT (source_table, source_id)
    DO UPDATE SET
      title = EXCLUDED.title,
      subtitle = EXCLUDED.subtitle,
      updated_at = NOW();
  `
}

export default class extends BaseSchema {
  protected tableName = 'search_documents'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.string('id').defaultTo(this.raw('nanoid()')).primary().unique().notNullable()
      table.string('source_table').notNullable()
      table.string('source_id').notNullable()
      table.text('title').notNullable()
      table.text('subtitle').nullable()
      table
        .specificType('vector', 'tsvector')
        .notNullable()
        .defaultTo(this.raw(`to_tsvector('english', '')`))
      table.timestamp('created_at').notNullable().defaultTo(this.now())
      table.timestamp('updated_at').notNullable().defaultTo(this.now())

      table.unique(['source_table', 'source_id'])
      table.index(['source_table'])
      table.index(['source_id'])
    })

    this.schema.raw(
      `CREATE INDEX IF NOT EXISTS search_documents_vector_idx ON ${this.tableName} USING GIN (vector)`,
    )

    this.schema.raw(`
      CREATE OR REPLACE FUNCTION search_documents_vector_sync()
      RETURNS trigger AS $$
      BEGIN
        NEW.vector := to_tsvector('english', coalesce(NEW.title, '') || ' ' || coalesce(NEW.subtitle, ''));
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `)

    this.schema.raw(`
      CREATE TRIGGER search_documents_vector_update
      BEFORE INSERT OR UPDATE ON ${this.tableName}
      FOR EACH ROW
      EXECUTE FUNCTION search_documents_vector_sync();
    `)

    for (const source of SEARCH_SOURCES) {
      this.schema.raw(createUpsertFunctionSQL(this.tableName, source))
      this.schema.raw(createDeleteFunctionSQL(this.tableName, source))
      this.schema.raw(createUpsertTriggerSQL(source))
      this.schema.raw(createDeleteTriggerSQL(source))
      this.schema.raw(backfillSQL(this.tableName, source))
    }
  }

  public async down() {
    for (const source of SEARCH_SOURCES) {
      this.schema.raw(
        `DROP TRIGGER IF EXISTS ${upsertTriggerName(source.sourceTable)} ON ${quoteIdentifier(source.sourceTable)}`,
      )
      this.schema.raw(
        `DROP TRIGGER IF EXISTS ${deleteTriggerName(source.sourceTable)} ON ${quoteIdentifier(source.sourceTable)}`,
      )
    }
    this.schema.raw(`DROP TRIGGER IF EXISTS search_documents_vector_update ON ${this.tableName}`)

    for (const source of SEARCH_SOURCES) {
      this.schema.raw(`DROP FUNCTION IF EXISTS ${upsertFunctionName(source.sourceTable)}()`)
      this.schema.raw(`DROP FUNCTION IF EXISTS ${deleteFunctionName(source.sourceTable)}()`)
    }
    this.schema.raw('DROP FUNCTION IF EXISTS search_documents_vector_sync()')

    this.schema.dropTable(this.tableName)
  }
}
