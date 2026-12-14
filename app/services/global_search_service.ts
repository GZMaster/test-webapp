import db from '@adonisjs/lucid/services/db'

type SearchRow = {
  id: string
  source_table: string
  source_id: string
  title: string
  subtitle?: string
  rank: number
}

export interface GlobalSearchItem {
  id: string
  title: string
  subtitle?: string
  url: string
  rank: number
}

export interface GlobalSearchGroup {
  table: string
  label: string
  items: GlobalSearchItem[]
}

interface SourceConfig {
  label: string
  toUrl: (sourceId: string) => string
}

const SOURCE_CONFIGS: Record<string, SourceConfig> = {}

function buildPrefixTsQuery(input?: string): string {
  if (!input) return ''

  const terms = input
    .trim()
    .split(/\s+/)
    .map((term) => term.replace(/[':!&|()]/g, '').trim())
    .filter(Boolean)

  if (terms.length === 0) return ''

  return terms.map((term) => `${term}:*`).join(' & ')
}

class GlobalSearchService {
  async search(searchQuery: string, limitPerTable = 5): Promise<GlobalSearchGroup[]> {
    const tsQuery = buildPrefixTsQuery(searchQuery)
    if (!tsQuery) return []

    const safeLimit = Math.min(Math.max(limitPerTable, 1), 10)

    const result = await db.rawQuery(
      `
      WITH ranked AS (
        SELECT
          id,
          source_table,
          source_id,
          title,
          subtitle,
          ts_rank_cd(vector, to_tsquery('english', ?)) AS rank,
          row_number() OVER (
            PARTITION BY source_table
            ORDER BY ts_rank_cd(vector, to_tsquery('english', ?)) DESC
          ) AS row_num
        FROM search_documents
        WHERE vector @@ to_tsquery('english', ?)
      )
      SELECT id, source_table, source_id, title, subtitle, rank
      FROM ranked
      WHERE row_num <= ?
      ORDER BY rank DESC
      `,
      [tsQuery, tsQuery, tsQuery, safeLimit],
    )

    const rows = (result.rows || []) as SearchRow[]

    const groupsMap = new Map<string, GlobalSearchGroup>()

    for (const row of rows) {
      const sourceConfig = SOURCE_CONFIGS[row.source_table]
      if (!sourceConfig) continue

      if (!groupsMap.has(row.source_table)) {
        groupsMap.set(row.source_table, {
          table: row.source_table,
          label: sourceConfig.label,
          items: [],
        })
      }

      groupsMap.get(row.source_table)?.items.push({
        id: row.id,
        title: row.title,
        subtitle: row.subtitle,
        url: sourceConfig.toUrl(row.source_id),
        rank: Number(row.rank || 0),
      })
    }

    return Array.from(groupsMap.values())
  }
}

export default new GlobalSearchService()
