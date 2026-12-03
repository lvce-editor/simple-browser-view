import * as ResponseTest from './_responseTest.ts'

export const name = 'simple-browser.response-418-text'

export const test = async ({ electronApp, expect, page }: ResponseTest.ElectronTestContext): Promise<void> => {
  await ResponseTest.verifyResponse(
    { electronApp, expect, page },
    {
      body: "I'm a teapot",
      expectedText: "I'm a teapot",
      headers: { 'content-type': 'text/plain; charset=utf-8' },
      statusCode: 418,
    },
  )
}
