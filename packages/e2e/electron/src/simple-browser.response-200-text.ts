import * as ResponseTest from './_responseTest.ts'

export const name = 'simple-browser.response-200-text'

export const test = async ({ electronApp, expect, page }: ResponseTest.ElectronTestContext): Promise<void> => {
  await ResponseTest.verifyResponse(
    { electronApp, expect, page },
    {
      body: 'plain text response',
      expectedText: 'plain text response',
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    },
  )
}
