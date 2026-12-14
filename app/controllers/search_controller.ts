import type { HttpContext } from '@adonisjs/core/http'
import globalSearchService from '#services/global_search_service'

export default class SearchController {
  async index({ request, response }: HttpContext) {
    const searchQuery = String(request.input('q', '')).trim()
    const limit = Number(request.input('limit', 5)) || 5

    if (searchQuery.length < 2) {
      return response.ok({ query: searchQuery, groups: [] })
    }

    const groups = await globalSearchService.search(searchQuery, limit)

    return response.ok({ query: searchQuery, groups })
  }
}
