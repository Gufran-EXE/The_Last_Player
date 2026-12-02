import { expect, test } from '@playwright/test'

test('goes from the content warning straight to the menu, lobby and the 3D game view', async ({ page }) => {
  // Includes the 21 s PLAYER_13 scene and the 7 s profile reveal.
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')

  // Content warning, then straight to the launcher: no intro, nothing to skip.
  await expect(page.getByRole('dialog', { name: /content warning/i })).toBeVisible()
  await page.getByRole('button', { name: /i understand/i }).click()
  await expect(page.getByRole('button', { name: /skip intro/i })).toHaveCount(0)

  // Launcher.
  await expect(page.getByRole('menuitem', { name: /start game/i })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: /continue game/i })).toHaveCount(0)
  await page.getByRole('menuitem', { name: /start game/i }).click()

  // Lobby: all twelve slots start empty, then the connection completes and we take slot 1.
  await expect(page.getByRole('button', { name: /^Slot \d+, open$/ })).toHaveCount(12)
  await expect(page.getByText('ONLINE - IDLE')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByRole('button', { name: /^Slot 1, .*you/ })).toBeVisible()
  await page.getByRole('button', { name: /^\[ ready \]$/i }).click()

  // Starting early brings PLAYER_13 forward: 13/12, then the announcement.
  await page.getByRole('button', { name: /start match/i }).click()
  await expect(page.getByText('INCOMING CONNECTION')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByLabel('13 of 12 players')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByRole('alertdialog', { name: 'SERVER 04' })).toBeVisible({ timeout: 10_000 })

  // The kick never works.
  await page.getByRole('button', { name: /^Slot 13, PLAYER_13/ }).click()
  await page.getByRole('button', { name: /kick player/i }).click({ timeout: 15_000 })
  await expect(page.getByText('YOU CANNOT REMOVE THE HOST.').first()).toBeVisible({ timeout: 6_000 })
  await expect(page.getByLabel('13 of 12 players')).toBeVisible()

  // Once it is settled, the match can start.
  await expect(page.getByText('ONLINE - OVER CAPACITY')).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: /start match/i }).click()

  // Game: after the 3 second countdown the lazy canvas mounts.
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 })

  // Esc opens the pause menu, and Return to title works.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: /paused/i })).toBeVisible()
  await page.getByRole('button', { name: /return to title/i }).click()

  // The launcher now offers Continue, because a save exists.
  await expect(page.getByRole('menuitem', { name: /continue game/i })).toBeVisible()

  expect(errors).toEqual([])
})

test('a returning player opens straight on the main menu, with no warning and no intro', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /i understand/i }).click()
  await expect(page.getByRole('menuitem', { name: /start game/i })).toBeVisible()

  await page.reload()
  // The menu is the very first thing on screen.
  await expect(page.getByRole('menuitem', { name: /start game/i })).toBeVisible({ timeout: 3_000 })
  await expect(page.getByRole('dialog', { name: /content warning/i })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /skip intro/i })).toHaveCount(0)
})

test('settings persist across a reload', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /i understand/i }).click()
  await page.getByRole('menuitem', { name: /settings/i }).click()
  await page.getByRole('radio', { name: 'HIGH' }).click()
  await page.keyboard.press('Escape')

  await page.reload()
  await page.getByRole('menuitem', { name: /settings/i }).click()
  await expect(page.getByRole('radio', { name: 'HIGH' })).toHaveAttribute('aria-checked', 'true')
})
