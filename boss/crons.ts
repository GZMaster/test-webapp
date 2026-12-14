import { worker } from '#boss/base'
import { cleanUp } from './jobs/main.js'

/**
 * Register all recurring cron schedules. Call after jobs are loaded (e.g. from start/events).
 * Starts boss if not already started, then registers each cron.
 */
export async function registerCrons(): Promise<void> {
  await worker.ensureStarted()

  await cleanUp.scheduleCron('0 0 * * *', { database: 'prod' })
}
