import type { ElectronTestContext } from './_responseTest.ts'
import * as Fixture from './_browserFixture.ts'

export const name = 'simple-browser.migrated-toolbar-menu'

export const test = async ({ electronApp, expect, page }: ElectronTestContext): Promise<void> => {
  const fixture = await Fixture.start({ electronApp, expect, page }, { preferences: { 'simpleBrowser.tabs.enabled': true } })
  try {
    const menuButton = page.locator('.SimpleBrowserMenuButton')
    await expect(menuButton).toHaveAttribute('aria-label', 'Customize and control Simple Browser')
    await Fixture.pressControl(menuButton)

    const menu = page.locator('#Menu-0')
    await expect(menu).toBeVisible()
    await expect(menu).toContainText('New Tab')
    await expect(menu).toContainText('Downloads')
    await expect(menu).toContainText('Zoom In')
    await expect(menu).toContainText('Zoom Out')
    await expect(menu).toContainText('Reset Zoom')
    await expect(menu).toContainText('Toggle Developer Tools')

    await Fixture.pressControl(page.locator('#Menu-0 .MenuItem').filter({ hasText: 'New Tab' }))
    const locator1 = page.locator('.SimpleBrowserTab')
    await expect(locator1).toHaveCount(2)

    await Fixture.pressControl(menuButton)
    await Fixture.pressControl(page.locator('#Menu-0 .MenuItem').filter({ hasText: 'Close Tab' }))
    const locator2 = page.locator('.SimpleBrowserTab')
    await expect(locator2).toHaveCount(1)
  } finally {
    await fixture.close()
  }
}
