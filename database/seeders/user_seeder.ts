import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import User from '#models/user'

export default class extends BaseSeeder {
  async run() {
    await User.createMany([
      {
        fullName: 'Admin User',
        email: 'admin@test.com',
        password: 'password',
        role: 'admin',
        emailVerified: true,
        emailVerifiedAt: DateTime.now(),
      },
    ])
  }
}
