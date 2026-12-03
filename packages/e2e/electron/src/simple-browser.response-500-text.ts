import * as ResponseTest from './_responseTest.ts'

export const name = 'simple-browser.response-500-text'

export const test = async ({ electronApp, expect, page }: ResponseTest.ElectronTestContext): Promise<void> => {
  await ResponseTest.verifyResponse(
    { electronApp, expect, page },
    {
      body: 'Internal Server Error',
      expectedText: 'Internal Server Error',
      headers: { 'content-type': 'text/plain; charset=utf-8' },
      statusCode: 500,
    },
  )
}
