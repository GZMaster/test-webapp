import testUtils from '@adonisjs/core/services/test_utils'
import { faker } from '@faker-js/faker'
import { test } from '@japa/runner'
import User from '#models/user'

test.group('Workspaces e2e', (group) => {
  group.each.setup(async () => {
    await testUtils.db().truncate()
  })

  test('login redirects to workspace onboarding when user has no workspace', async ({ visit }) => {
    const email = faker.internet.email({ domain: 'example.com' })
    await User.create({
      fullName: 'No Workspace User',
      email: email,
      password: 'password123',
      role: 'normal_user',
      emailVerified: true,
    })

    const page = await visit('/login')

    await page.locator('input[name="email"]').fill(email)
    await page.locator('input[name="password"]').fill('password123')
    await page.locator('button[type="submit"]').click()

    await page.waitForURL('/onboarding/workspace')
    await page.assertPath('/onboarding/workspace')
  })

  test('authenticated user can create and switch workspaces', async ({ visit }) => {
    const email = faker.internet.email({ domain: 'example.com' })
    await User.create({
      fullName: 'Workspace Owner',
      email,
      password: 'password123',
      role: 'normal_user',
      emailVerified: true,
    })

    const page = await visit('/login')

    // Login
    await page.locator('input[name="email"]').fill(email)
    await page.locator('input[name="password"]').fill('password123')
    await page.locator('button[type="submit"]').click()

    // Should redirect to onboarding (no workspaces yet)
    await page.waitForURL('/onboarding/workspace')

    // Create first workspace
    await page.locator('input[name="name"]').fill('Workspace A')
    await page.locator('button[type="submit"]').click()

    // Should redirect to dashboard after creating workspace
    await page.waitForURL('/dashboard')
    await page.assertPath('/dashboard')

    // Open workspace switcher and create another workspace
    await page.locator('button:has-text("Workspace A")').click()

    // Click "Create new workspace" option in dropdown
    await page.locator('text="Create new workspace"').click()

    // Fill in the modal
    await page.locator('input[id="workspace-name"]').fill('Workspace B')
    await page.locator('button[type="submit"]:has-text("Create workspace")').click()

    // Wait for workspace to be created and switched
    await page.waitForTimeout(1000)

    // Verify the active workspace changed
    await page.assertExists('button:has-text("Workspace B")')

    // Open workspace switcher again to verify both workspaces exist
    await page.locator('button:has-text("Workspace B")').click()
    await page.assertExists('text="Workspace A"')
    await page.assertExists('text="Workspace B"')

    // Switch to Workspace A
    await page.locator('text="Workspace A"').click()
    await page.waitForTimeout(500)

    // Verify switched back to Workspace A
    await page.assertExists('button:has-text("Workspace A")')
  })
})
