import type { ElectronApplication, Locator, Page } from '@playwright/test'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ElectronTestContext } from './_responseTest.ts'
import * as SimpleBrowser from './_simpleBrowser.ts'
import * as TestServer from './_testServer.ts'

export interface BrowserFixture extends ElectronTestContext {
  readonly address: Locator
  readonly browser: Locator
  readonly close: () => Promise<void>
  readonly guest: Page
  readonly newTab: (path?: string) => Promise<Page>
  readonly requests: string[]
  readonly server: TestServer.TestServer
  readonly suggestions: Locator
  readonly tabs: Locator
}

export const pressControl = async (locator: Locator): Promise<void> => {
  // eslint-disable-next-line e2e/no-direct-click -- exercises real browser controls and page content
  await locator.click()
}

const commandPaletteShortcut = process.platform === 'darwin' ? 'Meta+Shift+P' : 'Control+Shift+P'

export const command = async ({ expect, page }: Pick<ElectronTestContext, 'expect' | 'page'>, label: string): Promise<void> => {
  const picker = page.locator('.QuickPick')
  const input = picker.locator('input')
  const option = picker.getByRole('option', { exact: true, name: label })
  await page.bringToFront()
  let attempt = 0
  // The palette can open before every command is registered after a reload; reopening it queries the commands again.
  await expect(async () => {
    attempt++
    if (attempt > 1) process.stderr.write(`[simple-browser-e2e] reopening the command palette for "${label}" (attempt ${attempt})\n`)
    await page.keyboard.press('Escape')
    await expect(picker).toBeHidden()
    await page.keyboard.press(commandPaletteShortcut)
    await expect(input).toBeFocused()
    await input.fill(`>${label}`)
    await expect(input).toHaveValue(`>${label}`)
    await expect(option).toBeVisible({ timeout: 5000 })
  }).toPass({ timeout: 20_000 })
  await pressControl(option)
  await expect(picker).toBeHidden()
}

const writeConfiguration = async (electronApp: ElectronApplication, filename: string, values: unknown): Promise<void> => {
  const profile = process.env.SIMPLE_BROWSER_TEST_PROFILE
  if (!profile) throw new Error('Run Electron tests using npm run e2e:electron to isolate configuration')
  const configHome = await electronApp.evaluate(() => process.env.XDG_CONFIG_HOME)
  if (!configHome || configHome === process.env.XDG_CONFIG_HOME) {
    throw new Error('Expected the test launcher to isolate the Electron configuration directory')
  }
  for (const name of ['lvce', 'lvce-oss']) {
    const directory = join(configHome, name)
    await mkdir(directory, { recursive: true })
    await writeFile(join(directory, filename), JSON.stringify(values))
  }
}

export const settings = async (electronApp: ElectronApplication, values: Readonly<Record<string, unknown>>): Promise<void> => {
  await writeConfiguration(electronApp, 'settings.json', values)
}

export const keybindings = async (electronApp: ElectronApplication, values: readonly Readonly<Record<string, unknown>>[]): Promise<void> => {
  await writeConfiguration(electronApp, 'keybindings.json', values)
}

const diagnosticPrefix = '[simple-browser-e2e]'

export const isRunning = (electronApp: ElectronApplication): boolean => {
  const child = electronApp.process()
  return child.exitCode === null && child.signalCode === null
}

const waitForExit = async (electronApp: ElectronApplication, timeout: number): Promise<void> => {
  if (!isRunning(electronApp)) return
  try {
    await once(electronApp.process(), 'exit', { signal: AbortSignal.timeout(timeout) })
  } catch {
    // Still running: the failure is unrelated to an Electron exit.
  }
}

// Replaces an opaque Playwright "Target ... has been closed" error with the Electron exit status when the app died.
export const explainFailure = async (electronApp: ElectronApplication, error: unknown): Promise<unknown> => {
  // The inspector connections close slightly before Node observes the process exit.
  await waitForExit(electronApp, 2000)
  if (isRunning(electronApp)) return error
  const child = electronApp.process()
  return new Error(
    `Electron exited during the test (code=${child.exitCode}, signal=${child.signalCode}); see ${diagnosticPrefix} lines in the browser logs`,
    { cause: error },
  )
}

const watchElectron = async (electronApp: ElectronApplication, diagnostics: string[]): Promise<void> => {
  electronApp.process().once('exit', (code, signal) => {
    const message = `Electron process exited: code=${code} signal=${signal}`
    diagnostics.push(message)
    // The launcher closes the app normally after each test, so only report abnormal exits immediately.
    if (code !== 0 || signal) process.stderr.write(`${diagnosticPrefix} ${message}\n`)
  })
  await electronApp.evaluate(({ app }, prefix) => {
    app.on('child-process-gone', (_event, details) => {
      console.error(`${prefix} child-process-gone ${JSON.stringify(details)}`)
    })
    app.on('render-process-gone', (_event, contents, details) => {
      console.error(`${prefix} render-process-gone url=${contents.getURL()} ${JSON.stringify(details)}`)
    })
  }, diagnosticPrefix)
}

export const reset = async ({ electronApp, page }: ElectronTestContext, preferences: Readonly<Record<string, unknown>> = {}): Promise<void> => {
  await settings(electronApp, preferences)
  await electronApp.evaluate(({ BrowserWindow, WebContentsView }) => {
    const window = BrowserWindow.getAllWindows()[0]
    window.webContents.closeDevTools()
    window.webContents.setZoomLevel(0)
    for (const view of window.contentView.children) {
      if (view instanceof WebContentsView && view.webContents !== window.webContents) view.webContents.close()
    }
    window.setSize(1200, 850)
    window.focus()
  })
  await page.evaluate(() => globalThis.localStorage.clear())
  await page.reload()
  await page.locator('.Workbench').waitFor({ state: 'visible' })
  await page.locator('.StatusBar').waitFor({ state: 'visible' })
  await page.evaluate(async () => {
    await globalThis.document.fonts.ready
  })
}

export const start = async (
  context: ElectronTestContext,
  {
    preferences = {},
    storage = {},
  }: { readonly preferences?: Readonly<Record<string, unknown>>; readonly storage?: Readonly<Record<string, string>> } = {},
): Promise<BrowserFixture> => {
  const artifactDirectory = join(process.cwd(), '.test-with-playwright', 'artifacts')
  await mkdir(artifactDirectory, { recursive: true })
  await context.page.context().tracing.start({ screenshots: true, snapshots: true, sources: true })
  let server: TestServer.TestServer | undefined
  const errors: string[] = []
  const onPageError = (error: Error): void => {
    errors.push(String(error))
  }
  context.page.on('pageerror', onPageError)
  const close = async (): Promise<void> => {
    try {
      await writeFile(join(artifactDirectory, `${process.env.SIMPLE_BROWSER_TEST_NAME || 'browser'}.errors.json`), JSON.stringify(errors))
      // A crashed app cannot return its trace; the exit status is already in the errors file and the browser logs.
      if (isRunning(context.electronApp)) {
        process.stderr.write(`[simple-browser-e2e] STEP ${Date.now()} tracing stop start\n`)
        await context.page.context().tracing.stop({ path: join(artifactDirectory, `${process.env.SIMPLE_BROWSER_TEST_NAME || 'browser'}.zip`) })
        process.stderr.write(`[simple-browser-e2e] STEP ${Date.now()} tracing stop done\n`)
      }
    } finally {
      context.page.off('pageerror', onPageError)
      await server?.close()
    }
  }
  try {
    await watchElectron(context.electronApp, errors)
    await context.expect.poll(() => context.electronApp.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isVisible())).toBe(true)
    await reset(context, preferences)
    const requests: string[] = []
    server = await TestServer.start((request, response) => {
      const path = request.url || '/'
      requests.push(path)
      if (path === '/picture.png') {
        response.writeHead(200, { 'content-type': 'image/png' })
        response.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+afooAAAAASUVORK5CYII=', 'base64'))
        return
      }
      const title = ['/two', '/three'].includes(path.split('?', 1)[0]) ? { '/three': 'Three', '/two': 'Two' }[path.split('?', 1)[0]] : 'One'
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      response.end(
        `<!doctype html><html><head><title>${title}</title><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Crect width='16' height='16' fill='red'/%3E%3C/svg%3E"></head><body style="margin:20px"><h1>${title}</h1><img id="picture" src="/picture.png" width="24" height="24"><input id="draft" aria-label="Draft"><textarea aria-label="Notes"></textarea><a href="/two">Next page</a><a href="/two" target="_blank">Background link</a><a href="#section">Section link</a><button id="push" onclick="history.pushState({},'', '/pushed')">Push state</button><div style="height:2000px"></div><h2 id="section">Section</h2><script>window.documentToken=crypto.randomUUID()</script></body></html>`,
      )
    })
    await context.page.evaluate((values) => {
      for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value)
    }, storage)
    await SimpleBrowser.show(context.page)
    const activeServer = server
    const guest = await SimpleBrowser.openUrl(context.page, `${server.url}/one`)
    const browser = context.page.locator('.SimpleBrowser').nth(-1)
    return {
      ...context,
      address: browser.locator('.SimpleBrowserHeader input.InputBox'),
      browser,
      close,
      guest,
      newTab: async (path = '/two'): Promise<Page> => {
        const count = await browser.getByRole('tab').count()
        await pressControl(browser.getByRole('button', { exact: true, name: 'New Tab' }))
        await context.expect(browser.getByRole('tab')).toHaveCount(count + 1)
        await context.expect(browser.locator('.SimpleBrowserHeader input.InputBox')).toBeFocused()
        await context.expect(browser.locator('.SimpleBrowserHeader input.InputBox')).toHaveValue('')
        return SimpleBrowser.openUrl(context.page, `${activeServer.url}${path}`)
      },
      requests,
      server,
      suggestions: browser.locator('.SimpleBrowserSuggestion'),
      tabs: browser.getByRole('tab'),
    }
  } catch (error) {
    await close()
    throw error
  }
}

export const toggle = async (page: Page): Promise<void> => {
  const wasExpanded = (await page.locator('.BrowserFullWidth').count()) > 0
  await pressControl(page.locator('.SimpleBrowserFullWidthButton').nth(-1))
  await page.waitForFunction((previous) => Boolean(document.querySelector('.BrowserFullWidth')) !== previous, wasExpanded)
}

export const tapControl = async (page: Page): Promise<void> => {
  await page.keyboard.down('ControlLeft')
  await page.keyboard.up('ControlLeft')
}

export const doubleControl = async (page: Page): Promise<void> => {
  await tapControl(page)
  await tapControl(page)
}

export const tabMenu = async (page: Page, tab: Locator, label: string): Promise<void> => {
  // eslint-disable-next-line e2e/no-direct-click -- opens the actual tab context menu
  await tab.click({ button: 'right' })
  await pressControl(page.getByRole('menuitem', { exact: true, name: label }))
}

export const gesture = async ({ electronApp }: Pick<ElectronTestContext, 'electronApp'>, url?: string): Promise<void> => {
  await electronApp.evaluate(({ BrowserWindow, webContents }, targetUrl) => {
    const window = BrowserWindow.getAllWindows()[0]
    if (!window.isFocused()) window.focus()
    const target = targetUrl ? webContents.getAllWebContents().find((item) => item.getURL() === targetUrl)! : window.webContents
    if (!target.isFocused()) target.focus()
    for (const type of ['keyDown', 'keyUp', 'keyDown', 'keyUp'] as const) target.sendInputEvent({ keyCode: 'Control', type })
  }, url)
}
