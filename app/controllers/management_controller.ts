import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

export default class AdminController {
  async index({ request, inertia }: HttpContext) {
    const queryParams = await request.paginationQs()
    const page = queryParams.page || 1
    const perPage = queryParams.perPage || 20

    const totalUsersRow = await db.from('users').count('* as total').first()
    const totalActivityRow = await db.from('audits').count('* as total').first()

    const totalUsers = Number(totalUsersRow?.total || 0)
    const totalActivity = Number(totalActivityRow?.total || 0)

    const auditsBaseQuery = db.from('audits').leftJoin('users', 'audits.user_id', 'users.id')

    const audits = await auditsBaseQuery
      .clone()
      .select(
        'audits.id',
        'audits.event',
        'audits.auditable_type',
        'audits.auditable_id',
        'audits.user_id',
        'audits.created_at',
        'users.email as user_email',
        'users.full_name as user_full_name',
      )
      .orderBy('audits.created_at', 'desc')
      .paginate(page, perPage)

    return inertia.render('management/index', {
      stats: { totalUsers, totalActivity },
      activities: audits,
    })
  }
}
