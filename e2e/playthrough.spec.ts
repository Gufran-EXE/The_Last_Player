import { expect, test, type Page } from '@playwright/test'

/** The dev-only hook, as seen from inside the page (mirrors src/features/diagnostics/debugApi.ts). */
interface TlpApi {
  noPointerLock: () => void
  teleport: (x: number, z: number, yaw?: number) => void
  use: (id: string) => void
  calm: () => void
  state: () => { zone: string; flags: Record<string, unknown>; entity: string }
}

declare global {
  interface Window {
    __tlp?: TlpApi
  }
}

/**
 * A full playthrough to the true ending in a real browser, using the dev-only window.__tlp hook
 * to stand next to things instead of walking (src/features/diagnostics/debugApi.ts).
 * Puzzles, chat choices, the terminal and the console are all driven through the real UI.
 */

const flag = (page: Page, key: string) =>
  page.waitForFunction((k) => Boolean(window.__tlp?.state().flags[k]), key, { timeout: 60_000 })

const zone = (page: Page, id: string) =>
  page.waitForFunction((z) => window.__tlp?.state().zone === z, id, { timeout: 30_000 })

async function use(page: Page, id: string) {
  await page.evaluate((i) => window.__tlp?.use(i), id)
}

async function closeWindow(page: Page) {
  await page.getByRole('button', { name: /^\[ close \]$/i }).click()
}

/** Wait for a chat choice and pick it by number key. */
async function choose(page: Page, label: RegExp, key: string) {
  await expect(page.getByRole('button', { name: label })).toBeVisible({ timeout: 30_000 })
  await page.keyboard.press(key)
}

test('plays from boot to the RELEASE ending', async ({ page }) => {
  test.setTimeout(300_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })

  // Boot, launcher, lobby. PLAYER_13 arrives when we try to start.
  await page.goto('/')
  await page.getByRole('button', { name: /i understand/i }).click()
  await page.getByRole('menuitem', { name: /start game/i }).click()
  await expect(page.getByText('ONLINE - IDLE')).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: /^\[ ready \]$/i }).click()
  await page.getByRole('button', { name: /start match/i }).click()
  await expect(page.getByText('ONLINE - OVER CAPACITY')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: /start match/i }).click()

  // ACT I: THE HOLLOW.
  await page.waitForFunction(() => Boolean(window.__tlp), undefined, { timeout: 30_000 })
  await page.evaluate(() => window.__tlp?.noPointerLock())
  await expect(page.getByText('FIND OUT WHAT HAPPENED ON THE ACCESS ROAD')).toBeVisible({ timeout: 15_000 })
  await choose(page, /\[1\] yes\./, 'Digit1')

  await use(page, 'h_ward_email')
  await expect(page.getByRole('dialog', { name: /EMAIL: Shutdown order/i })).toBeVisible()
  await closeWindow(page)
  await choose(page, /\[1\] /, 'Digit1') // give the real handle

  await use(page, 'h_wren_note')
  await closeWindow(page)
  await page.evaluate(() => window.__tlp?.calm())

  await use(page, 'h_radio')
  const dial = page.getByLabel('Dial')
  await dial.focus()
  for (let i = 0; i < 77; i++) await dial.press('ArrowRight')
  await expect(page.getByText('40.7 MHz')).toBeVisible()
  await page.getByRole('button', { name: /lock frequency/i }).click()
  await flag(page, 'relay_online')

  await use(page, 'h_gate')
  await zone(page, 'stationNine')

  // ACT II: STATION NINE.
  await expect(page.getByText('SEARCH THE STUDIO OFFICES')).toBeVisible({ timeout: 15_000 })
  await use(page, 's_okafor')
  await closeWindow(page)
  await use(page, 's_keycard')
  await choose(page, /\[1\] okay\. show me\./, 'Digit1')
  await use(page, 's_tape')
  await choose(page, /\[1\] listen to all of it\./, 'Digit1')
  await expect(page.getByRole('dialog', { name: /TAPE: Mara's final tape/i })).toBeVisible({ timeout: 15_000 })
  await closeWindow(page)
  await use(page, 's_mara_note')
  await closeWindow(page)
  await use(page, 's_server_door')
  await flag(page, 'door_server_open')
  await use(page, 's_server_log')
  await closeWindow(page)

  // The chase. Whether it catches us or loses us, the lift unlocks afterwards.
  await flag(page, 'first_chase_survived')
  await page.evaluate(() => window.__tlp?.calm())
  await use(page, 's_lift')
  for (const digit of '0247') await page.getByRole('button', { name: `[ ${digit} ]` }).click()
  await page.getByRole('button', { name: '[ OK ]' }).click()
  await zone(page, 'underlevel')

  // ACT III: UNDERLEVEL.
  await expect(page.getByText('THE CORRIDOR LOOPS. FIND OUT WHY')).toBeVisible({ timeout: 15_000 })
  await page.evaluate(() => window.__tlp?.teleport(-9, 7, Math.PI / 2))
  await choose(page, /\[1\] let them go\./, 'Digit1')
  await flag(page, 'ghosts_free')
  for (const name of ['nightjar', 'kilobyte', 'saltline', 'paper_saint']) await use(page, `u_ghost_${name}`)
  await flag(page, 'all_ghosts_free')

  await page.evaluate(() => window.__tlp?.teleport(10, 8, -Math.PI / 2))
  await use(page, 'u_tester_data')
  await closeWindow(page)
  await flag(page, 'loop_broken')
  await page.evaluate(() => window.__tlp?.calm())

  await use(page, 'u_terminal')
  const terminal = page.getByLabel('SERVER-04 ADMIN>')
  await terminal.fill('read sessions.log')
  await terminal.press('Enter')
  await expect(page.getByText(/prediction accuracy: 100%/)).toBeVisible()
  await terminal.fill('connect S04-13')
  await terminal.press('Enter')
  await flag(page, 'console_access')

  // The console. Status first, then the true ending.
  await page.evaluate(() => window.__tlp?.teleport(0, -42, 0))
  await page.evaluate(() => window.__tlp?.calm())
  await use(page, 'u_console')
  const root = page.getByLabel('ROOT>')
  await root.fill('status')
  await root.press('Enter')
  await expect(page.getByText(/\[OK\] the twelve, at peace/)).toBeVisible()
  await root.fill('RELEASE')
  await root.press('Enter')

  await expect(page.getByText('HOSTING KEY ACCEPTED.')).toBeVisible({ timeout: 15_000 })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'SLOT RELEASED' })).toBeVisible()
  await expect(page.getByLabel('Endings seen')).toContainText('[I]')

  // Back to the title: the finished run is cleared, so there is nothing to continue.
  await page.getByRole('button', { name: /return to title/i }).click()
  await expect(page.getByRole('menuitem', { name: /start game/i })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: /continue game/i })).toHaveCount(0)

  expect(errors).toEqual([])
})
