import env from '#start/env'

/**
 * PostgreSQL connection string for pg-boss.
 * Uses the same DB as the app (DEV_DB / PROD_DB) based on APP_ENV.
 */

const connectionString = `postgresql://${env.get('DB_USER')}:${env.get('DB_PASSWORD')}@${env.get('DB_HOST')}:${env.get('DB_PORT')}/${env.get('DB_DATABASE')}`

export default {
  connectionString,
  /** pg-boss schema name (separate from app tables) */
  schema: 'pgboss',
}
