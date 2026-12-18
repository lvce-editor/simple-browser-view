import type { ElectronTestContext } from './_responseTest.ts'
import * as Fixture from './_browserFixture.ts'

const nonZeroPixelWidthRegex = /^[1-9]\d*(?:\.\d+)?px$/

export const name = 'simple-browser.migrated-history'

export const test = async ({ electronApp, expect, page }: ElectronTestContext): Promise<void> => {
  await Fixture.reset({ electronApp, expect, page })

  await page.evaluate(
    (entries) => globalThis.localStorage.setItem('simple-browser-history', JSON.stringify(entries)),
    [
      { date: Date.UTC(2026, 8, 2, 11, 15), url: 'https://older.example' },
      { date: Date.UTC(2026, 8, 3, 12, 30), url: 'https://newer.example/docs' },
    ],
  )
  await Fixture.command({ expect, page }, 'Simple Browser: Open History')

  const historyView = page.locator('.SimpleBrowserHistory')
  await expect(historyView).toBeVisible()
  await expect(historyView).toHaveCSS('width', nonZeroPixelWidthRegex)
  const locator1 = historyView.locator('h1')
  await expect(locator1).toHaveText('History')
  const locator2 = historyView.locator('input')
  await expect(locator2).toHaveAttribute('placeholder', 'Search history')
  const entries = historyView.locator('.SimpleBrowserHistoryEntry')
  // Opening the browser also records a visit to its start page, so only the migrated entries are counted.
  const migratedEntries = entries.filter({ hasText: '.example' })
  await expect(migratedEntries).toHaveCount(2)
  const firstUrl = migratedEntries.nth(0).locator('.SimpleBrowserHistoryUrl')
  await expect(firstUrl).toHaveText('https://newer.example/docs')
  const secondUrl = migratedEntries.nth(1).locator('.SimpleBrowserHistoryUrl')
  await expect(secondUrl).toHaveText('https://older.example')

  await Fixture.pressControl(migratedEntries.nth(0).locator('.SimpleBrowserHistoryRemove'))
  await expect(migratedEntries).toHaveCount(1)
  const locator3 = migratedEntries.locator('.SimpleBrowserHistoryUrl')
  await expect(locator3).toHaveText('https://older.example')

  await Fixture.pressControl(historyView.locator('.SimpleBrowserHistoryControls button'))
  await expect(entries).toHaveCount(0)
}
