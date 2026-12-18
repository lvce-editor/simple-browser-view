import type { ElectronTestContext } from './_responseTest.ts'
import * as Fixture from './_browserFixture.ts'
import * as SimpleBrowser from './_simpleBrowser.ts'
import * as TestServer from './_testServer.ts'

export const name = 'simple-browser.basic-auth'

const username = 'test-user'
const password = ['test', 'password'].join('-')
const credentials = [username, password].join(':')
const expectedAuthorization = `Basic ${Buffer.from(credentials).toString('base64')}`

export const test = async ({ electronApp, expect, page }: ElectronTestContext): Promise<void> => {
  // TEMPORARY diagnostics
  const log = (message: string): void => {
    process.stderr.write(`[simple-browser-e2e] AUTH ${Date.now()} ${message}\n`)
  }
  await electronApp.evaluate(({ app }) => {
    app.on('login', (_event, contents, details, authInfo) => {
      console.error(`[simple-browser-e2e] AUTH ${Date.now()} main login wc=${contents?.id} url=${details.url} first=${details.firstAuthAttempt} realm=${authInfo.realm}`)
    })
  })
  const server = await TestServer.start((request, response) => {
    log(`server ${request.method} ${request.url} auth=${request.headers.authorization ? (request.headers.authorization === expectedAuthorization ? 'correct' : 'wrong') : 'none'}`)
    if (request.url !== '/private') {
      response.writeHead(404)
      response.end()
      return
    }
    if (request.headers.authorization !== expectedAuthorization) {
      response.writeHead(401, {
        'content-type': 'text/plain; charset=utf-8',
        'www-authenticate': 'Basic realm="Simple Browser Test"',
      })
      response.end('Authentication required')
      return
    }
    response.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
    })
    response.end('<!doctype html><html><head><link rel="icon" href="data:,"></head><body><h1>Authenticated content</h1></body></html>')
  })
  const privateUrl = `${server.url}/private`
  const dump = async (label: string): Promise<void> => {
    const state = await page.evaluate(() => {
      const forms = [...document.querySelectorAll('.SimpleBrowserLoginForm')] as HTMLFormElement[]
      return forms.map((form) => ({
        active: document.activeElement?.getAttribute('name') || document.activeElement?.className,
        password: (form.elements.namedItem('password') as HTMLInputElement | null)?.value.length,
        requestId: form.dataset.requestId,
        username: (form.elements.namedItem('username') as HTMLInputElement | null)?.value,
      }))
    })
    log(`${label} dialogs=${JSON.stringify(state)}`)
  }
  try {
    await SimpleBrowser.show(page)
    await SimpleBrowser.setUrl(page, privateUrl)

    const dialog = page.getByRole('dialog', { name: 'Sign in to website' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('“Simple Browser Test” requires a username and password.')
    await expect(dialog).toContainText('127.0.0.1')
    const passwordInput = dialog.getByLabel('Password')
    await expect(passwordInput).toHaveAttribute('type', 'password')
    const form = dialog.locator('form')
    await expect(form).toHaveAttribute('data-request-id', /.+/)
    const firstRequestId = await form.getAttribute('data-request-id')
    await dialog.getByLabel('Username').fill(username)
    await passwordInput.fill('incorrect-password')
    await passwordInput.press('Enter')
    // A rejected sign-in settles the first challenge and Electron asks again with a new request id.
    // Wait for that retry dialog, otherwise Cancel can target the already settled first challenge.
    await expect(form).toHaveAttribute('data-request-id', /.+/)
    await expect(form).not.toHaveAttribute('data-request-id', firstRequestId ?? '')
    await expect(passwordInput).toHaveValue('')
    await expect(dialog).toBeVisible()
    await dump('before cancel')
    await Fixture.pressControl(dialog.getByRole('button', { exact: true, name: 'Cancel' }))
    log('cancel clicked')
    await expect(dialog).toBeHidden({ timeout: 10_000 })

    log('second navigation')
    await SimpleBrowser.setUrl(page, privateUrl)
    await expect(dialog).toBeVisible()
    await dump('second dialog visible')
    await dialog.getByLabel('Username').fill(username)
    await passwordInput.fill(password)
    await dump('before correct submit')
    await passwordInput.press('Enter')
    log('correct submit pressed')
    try {
      await expect(dialog).toBeHidden()
    } catch (error) {
      await dump('after correct submit failure')
      throw error
    }

    const webContentsPage = await SimpleBrowser.waitForWebContentsPage(page, privateUrl)
    await expect(webContentsPage.getByRole('heading', { name: 'Authenticated content' })).toBeVisible()
  } finally {
    await server.close()
  }
}
