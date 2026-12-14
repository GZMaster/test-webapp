import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { updateManageUserValidator } from '#validators/manage_user'

export default class AdminUsersController {
  async index({ request, inertia }: HttpContext) {
    const queryParams = await request.paginationQs()
    const selectColumns = ['id', 'full_name', 'email', 'role', 'created_at', 'last_login_at']
    const users = await User.query()
      .select(selectColumns)
      .orderBy(queryParams.sortBy || 'created_at', queryParams.sortOrder || 'desc')
      .search(queryParams.search, 'users')
      .paginate(queryParams.page || 1, queryParams.perPage || 20)

    return inertia.render('management/users', { users })
  }

  async show({ params, request, inertia, response }: HttpContext) {
    const user = await User.find(params.id)
    if (!user) return response.notFound({ error: 'User not found' })

    const queryParams = await request.paginationQs()

    const auditsQuery = db.from('audits').where('user_id', user.id)

    const audits = await auditsQuery
      .clone()
      .orderBy('created_at', 'desc')
      .select(['id', 'event', 'auditable_type', 'auditable_id', 'metadata', 'created_at'])
      .paginate(queryParams.page || 1, queryParams.perPage || 20)
      .if(search, (query) => {
        const like = `%${search}%`
        query.where((q) => {
          q.where('event', 'ilike', like).orWhere('auditable_type', 'like', like)
        })
      })

    return inertia.render('management/user', {
      targetUser: user.serialize(),
      activity: audits,
    })
  }

  async edit({ params, inertia, response }: HttpContext) {
    const user = await User.find(params.id)
    if (!user) return response.notFound({ error: 'User not found' })

    return inertia.render('management/user-edit', {
      targetUser: user.serialize(),
    })
  }

  async update({ params, request, response }: HttpContext) {
    const user = await User.find(params.id)
    if (!user) return response.notFound({ error: 'User not found' })

    const body = await request.validateUsing(updateManageUserValidator)

    user.fullName = body.fullName?.trim() ? body.fullName.trim() : null
    user.role = body.role
    await user.save()

    return response.redirect(`/users/${user.id}`)
  }
}
