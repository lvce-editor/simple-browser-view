import type { ElectronTestContext } from './_responseTest.ts'
import * as SimpleBrowser from './_simpleBrowser.ts'

export const name = 'simple-browser.new-tab-input'

export const test = async ({ expect, page }: ElectronTestContext): Promise<void> => {
  await SimpleBrowser.show(page)
  const simpleBrowser = page.locator('.SimpleBrowser').nth(-1)
  // eslint-disable-next-line e2e/no-direct-click -- exercises the actual new-tab control
  await simpleBrowser.getByRole('button', { exact: true, name: 'New Tab' }).click()
  const input = simpleBrowser.getByRole('searchbox', { name: 'Search with Google' })

  await expect(input).toHaveCSS('user-select', 'none')
}
