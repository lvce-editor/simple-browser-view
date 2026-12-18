import type { ElectronTestContext } from './_responseTest.ts'
import * as Fixture from './_browserFixture.ts'
import * as SimpleBrowser from './_simpleBrowser.ts'
import * as TestServer from './_testServer.ts'

export const name = 'simple-browser.basic-auth'

const username = 'test-user'
const password = ['test', 'password'].join('-')
const credentials = [username, password].join(':')
const expectedAuthorization = `Basic ${Buffer.from(credentials).toString('base64')}`

export const test = async ({ expect, page }: ElectronTestContext): Promise<void> => {
  const server = await TestServer.start((request, response) => {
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
  try {
    await SimpleBrowser.show(page)
    await SimpleBrowser.setUrl(page, privateUrl)

    const dialog = page.getByRole('dialog', { name: 'Sign in to website' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('“Simple Browser Test” requires a username and password.')
    await expect(dialog).toContainText('127.0.0.1')
    const passwordInput = dialog.getByLabel('Password')
    // Submit with the button: Enter is routed through keybindings by the focus key, which follows the
    // dialog's autofocus asynchronously. Right after navigating it can still be the address bar's key, so Enter
    // would navigate again instead of submitting the form.
    const signIn = dialog.getByRole('button', { exact: true, name: 'Sign in' })
    await expect(passwordInput).toHaveAttribute('type', 'password')
    const form = dialog.locator('form')
    await expect(form).toHaveAttribute('data-request-id', /.+/)
    const firstRequestId = await form.getAttribute('data-request-id')
    await dialog.getByLabel('Username').fill(username)
    await passwordInput.fill('incorrect-password')
    await Fixture.pressControl(signIn)
    // A rejected sign-in settles the first challenge and Electron asks again with a new request id.
    // Wait for that retry dialog, otherwise Cancel can target the already settled first challenge.
    await expect(form).toHaveAttribute('data-request-id', /.+/)
    await expect(form).not.toHaveAttribute('data-request-id', firstRequestId ?? '')
    await expect(passwordInput).toHaveValue('')
    await expect(dialog).toBeVisible()
    await Fixture.pressControl(dialog.getByRole('button', { exact: true, name: 'Cancel' }))
    await expect(dialog).toBeHidden({ timeout: 10_000 })

    await SimpleBrowser.setUrl(page, privateUrl)
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Username').fill(username)
    await passwordInput.fill(password)
    await Fixture.pressControl(signIn)
    await expect(dialog).toBeHidden()

    const webContentsPage = await SimpleBrowser.waitForWebContentsPage(page, privateUrl)
    await expect(webContentsPage.getByRole('heading', { name: 'Authenticated content' })).toBeVisible()
  } finally {
    await server.close()
  }
}
