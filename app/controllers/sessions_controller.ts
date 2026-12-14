import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { SessionCollection } from '@adonisjs/session'

export default class SessionsController {
  async index({ auth, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const sessionCollection = await app.container.make(SessionCollection)
    const tagged = await sessionCollection.tagged(String(user.id))

    const sessions = tagged.map((s) => {
      const data = (s.data || {}) as Record<string, unknown>
      const device =
        (data.device as { browser?: string; os?: string; deviceType?: string } | undefined) || {}
      const browser = device.browser || 'Unknown Browser'
      const os = device.os || 'Unknown OS'
      return {
        id: s.id,
        isCurrent: s.id === session.sessionId,
        deviceType: device.deviceType ?? null,
        deviceLabel: device.deviceType || 'desktop',
        browserOs: `${browser} on ${os}`,
        ipAddress: (data.ipAddress as string) || 'Unknown IP',
        lastActivity: (data.lastActivity as string) || null,
        createdAt: (data.lastActivity as string) || null,
      }
    })

    return response.ok({ sessions })
  }

  async revoke({ auth, request, response, session }: HttpContext) {
    auth.getUserOrFail()
    const body = request.only(['sessionId'])

    if (!body.sessionId) {
      return response.badRequest({ error: 'Session ID is required' })
    }

    const sessionCollection = await app.container.make(SessionCollection)
    await sessionCollection.destroy(body.sessionId)

    if (session.sessionId === body.sessionId) {
      await auth.use('web').logout()
    }

    return response.ok({ message: 'Session revoked successfully' })
  }

  async revokeAll({ auth, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const sessionCollection = await app.container.make(SessionCollection)
    const tagged = await sessionCollection.tagged(String(user.id))

    for (const s of tagged) {
      if (s.id !== session.sessionId) {
        await sessionCollection.destroy(s.id)
      }
    }

    return response.ok({ message: 'All sessions revoked successfully' })
  }
}
