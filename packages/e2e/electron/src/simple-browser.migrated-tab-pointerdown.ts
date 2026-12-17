import type { ElectronTestContext } from './_responseTest.ts'
import * as Fixture from './_browserFixture.ts'

export const name = 'simple-browser.migrated-tab-pointerdown'

export const test = async ({ electronApp, expect, page }: ElectronTestContext): Promise<void> => {
  const fixture = await Fixture.start({ electronApp, expect, page }, { preferences: { 'simpleBrowser.tabs.enabled': true } })
  try {
    await Fixture.pressControl(page.getByRole('button', { exact: true, name: 'New Tab' }))

    const tabs = page.locator('.SimpleBrowserTab')
    await expect(tabs).toHaveCount(2)
    const firstTab = tabs.nth(0)
    const secondTab = tabs.nth(1)
    await expect(secondTab).toHaveAttribute('aria-selected', 'true')

    // Pressing the close button on a background tab must not activate it.
    await firstTab.locator('.SimpleBrowserTabClose').dispatchEvent('pointerdown', { bubbles: true, button: 0 })
    await expect(secondTab).toHaveAttribute('aria-selected', 'true')

    // Check selection before dispatching pointerup or click.
    await firstTab.locator('.SimpleBrowserTabTitle').dispatchEvent('pointerdown', { bubbles: true, button: 0 })
    await expect(firstTab).toHaveAttribute('aria-selected', 'true')
    await expect(secondTab).toHaveAttribute('aria-selected', 'false')
  } finally {
    await fixture.close()
  }
}
