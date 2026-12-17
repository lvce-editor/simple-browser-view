import type { ElectronTestContext } from './_responseTest.ts'
import * as Fixture from './_browserFixture.ts'

export const name = 'simple-browser.keybinding-popup-position'

const getCenter = async (locator: ReturnType<ElectronTestContext['page']['locator']>): Promise<number> => {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Expected keybinding popup bounds')
  return box.x + box.width / 2
}

const getIdeCenter = async (page: ElectronTestContext['page']): Promise<number> => {
  const workbench = await page.locator('#Workbench').boundingBox()
  const preview = await page.locator('.PreviewArea').boundingBox()
  if (!workbench || !preview) throw new Error('Expected workbench and preview bounds')
  return workbench.x + (workbench.width - preview.width) / 2
}

export const test = async ({ electronApp, expect, page }: ElectronTestContext): Promise<void> => {
  await Fixture.keybindings(electronApp, [
    { args: ['app://keybindings'], command: 'Main.openUri', key: 3111, source: 'User' },
    { command: 'Layout.hideSideBar', key: 3102, source: 'User' },
    { args: ['simple-browser://'], command: 'Layout.showPreview', key: 2580, source: 'User' },
  ])
  await Fixture.reset({ electronApp, expect, page })
  // eslint-disable-next-line e2e/require-await -- BrowserContext.setDefaultTimeout is synchronous and returns void
  page.context().setDefaultTimeout(15_000)
  await page.locator('.Workbench').waitFor({ state: 'visible' })
  await page.locator('.SideBar .Explorer').waitFor({ state: 'visible' })
  await page.bringToFront()

  await page.keyboard.press('Control+Shift+k')
  const keybindings = page.locator('.KeyBindings')
  await expect(keybindings).toBeVisible()
  await page.keyboard.press('Control+Shift+b')
  const locator1 = page.locator('.SideBar')
  await expect(locator1).toHaveCount(0)
  await page.keyboard.press('Control+Alt+1')
  const locator2 = page.locator('.PreviewArea .SimpleBrowser')
  await expect(locator2).toBeVisible()

  const popup = page.locator('.Viewlet.DefineKeyBinding')
  const keybindingRows = keybindings.locator('.TableBody .TableRow')
  await expect(keybindingRows).not.toHaveCount(0)
  const firstKeybinding = keybindingRows.nth(0)
  // eslint-disable-next-line e2e/require-count-before-nth-interaction -- the keybindings table is virtualized, so its row count depends on the viewport; the assertion above waits for rows to render
  await firstKeybinding.dblclick()
  await expect(popup).toBeVisible()
  const locator3 = popup.locator('input')
  await expect(locator3).toBeVisible()
  const locator4 = popup.locator('input')
  await expect(locator4).toBeFocused()
  await expect.poll(() => getCenter(popup)).toBeCloseTo(await getIdeCenter(page), 0)
  await page.keyboard.press('Escape')
  await expect(popup).toBeHidden()

  const sash = await page.locator('.SashPreview').boundingBox()
  if (!sash) throw new Error('Expected preview sash bounds')
  await page.mouse.move(sash.x + sash.width / 2, sash.y + sash.height / 2)
  await page.mouse.down()
  await page.mouse.move(sash.x - 120, sash.y + sash.height / 2)
  await page.mouse.up()
  const locator5 = page.locator('.PreviewArea')
  await expect(locator5).toBeVisible()
  await firstKeybinding.dblclick()
  await expect(popup).toBeVisible()
  await expect.poll(() => getCenter(popup)).toBeCloseTo(await getIdeCenter(page), 0)

  await page.keyboard.press('Escape')
  await expect(popup).toBeHidden()
  await Fixture.pressControl(page.locator('.PreviewCloseButton'))
  const locator6 = page.locator('.PreviewArea')
  await expect(locator6).toHaveCount(0)
  await firstKeybinding.dblclick()
  await expect(popup).toBeVisible()
  await expect
    .poll(() => getCenter(popup))
    .toBeCloseTo(
      await page.locator('#Workbench').evaluate((element) => {
        const { width, x } = element.getBoundingClientRect()
        return x + width / 2
      }),
      0,
    )
}
