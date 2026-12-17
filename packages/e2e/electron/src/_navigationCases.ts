import type { ElectronTestContext } from './_responseTest.ts'
import * as Fixture from './_browserFixture.ts'
import * as SimpleBrowser from './_simpleBrowser.ts'
const cases: Partial<Record<string, (fixture: Fixture.BrowserFixture) => Promise<void>>> = {
  'address-focus-page': async ({ address, browser, electronApp, expect, guest, server }): Promise<void> => {
    await guest.locator('#draft').focus()
    await electronApp.evaluate(({ webContents }, url) => {
      const target = webContents.getAllWebContents().find((item) => item.getURL() === url)!
      target.focus()
      target.sendInputEvent({ keyCode: 'L', modifiers: ['control'], type: 'keyDown' })
      target.sendInputEvent({ keyCode: 'L', modifiers: ['control'], type: 'keyUp' })
    }, guest.url())
    await expect(address).toBeFocused()
    // Native focus and the asynchronous address-selection command can complete separately.
    await expect
      .poll(() => address.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd]))
      .toEqual([0, `${server.url}/one`.length])
    await expect(browser).toBeAttached()
  },
  'control-click': async ({ address, browser, electronApp, expect, guest, page, server, tabs }): Promise<void> => {
    const link = guest.getByRole('link', { name: 'Next page' })
    // eslint-disable-next-line e2e/no-direct-click -- exercises real link opening gestures in an embedded page
    await link.click({ modifiers: ['Control'] })
    await expect(tabs).toHaveCount(2)
    await expect(address).toHaveValue(`${server.url}/one`)
    const firstTab = tabs.nth(0)
    await expect(firstTab).toHaveAttribute('aria-selected', 'true')
    await expect
      .poll(() =>
        electronApp.evaluate(
          ({ webContents }, url) =>
            webContents
              .getAllWebContents()
              .find((item) => item.getURL() === url)
              ?.isFocused(),
          guest.url(),
        ),
      )
      .toBe(true)
    await expect(browser).toBeAttached()
  },
  hash: async ({ address, browser, expect, guest, server }): Promise<void> => {
    await Fixture.pressControl(guest.getByRole('link', { name: 'Section link' }))
    await expect(address).toHaveValue(`${server.url}/one#section`)
    const locator1 = guest.locator('#section')
    await expect(locator1).toBeInViewport()
    await expect(browser).toBeAttached()
  },
  'history-shortcut': async ({ address, expect, page, server }): Promise<void> => {
    await address.focus()
    await address.press('Control+h')
    const locator2 = page.locator('.Main')
    await expect(locator2).toContainText('History')
    const locator3 = page.locator('.Main')
    await expect(locator3).toContainText(server.url)
  },
  'middle-click': async ({ address, browser, electronApp, expect, guest, page, server, tabs }): Promise<void> => {
    const link = guest.getByRole('link', { name: 'Next page' })
    // eslint-disable-next-line e2e/no-direct-click -- exercises real link opening gestures in an embedded page
    await link.click({ button: 'middle' })
    await expect(tabs).toHaveCount(2)
    await expect(address).toHaveValue(`${server.url}/one`)
    const firstTab2 = tabs.nth(0)
    await expect(firstTab2).toHaveAttribute('aria-selected', 'true')
    await expect
      .poll(() =>
        electronApp.evaluate(
          ({ webContents }, url) =>
            webContents
              .getAllWebContents()
              .find((item) => item.getURL() === url)
              ?.isFocused(),
          guest.url(),
        ),
      )
      .toBe(true)
    await expect(browser).toBeAttached()
  },
  'page-title': async ({ browser, expect, guest, tabs }): Promise<void> => {
    await guest.evaluate(() => {
      document.title = 'Updated title'
    })
    const firstTab3 = tabs.nth(0)
    await expect(firstTab3).toHaveAttribute('aria-label', 'Updated title')
    const targetLocator = tabs.nth(0).getByRole('button', { exact: true, name: 'Close Updated title' })
    await expect(targetLocator).toBeVisible()
    await expect(browser).toBeAttached()
  },
  'push-state': async ({ address, browser, expect, guest, server }): Promise<void> => {
    await Fixture.pressControl(guest.getByRole('button', { name: 'Push state' }))
    await expect(address).toHaveValue(`${server.url}/pushed`)
    await expect(browser).toBeAttached()
  },
  'reload-preserves-url': async ({ address, browser, expect, guest, page, server, tabs }): Promise<void> => {
    const token = await guest.evaluate(() => window['documentToken'])
    await SimpleBrowser.clickButton(page, 'Reload')
    await guest.waitForFunction((previous) => Boolean(window['documentToken']) && window['documentToken'] !== previous, token)
    await expect(address).toHaveValue(`${server.url}/one`)
    await expect(tabs).toHaveCount(1)
    await expect(browser).toBeAttached()
  },
  'target-blank': async ({ address, expect, guest, server, tabs }): Promise<void> => {
    await Fixture.pressControl(guest.getByRole('link', { name: 'Background link' }))
    await expect(tabs).toHaveCount(2)
    await expect(address).toHaveValue(`${server.url}/two`)
    const opened = tabs.nth(1)
    await expect(opened).toHaveAttribute('aria-selected', 'true')
  },
  'updates-url': async ({ browser, expect }): Promise<void> => {
    await expect(browser).toBeAttached()
  },
}

export const run = async (context: ElectronTestContext, scenario: string): Promise<void> => {
  const fixture = await Fixture.start(context)

  try {
    const runCase = cases[scenario]
    if (!runCase) throw new Error('Unknown browser scenario: ' + scenario)
    await runCase(fixture)
  } finally {
    await fixture.close()
  }
}
