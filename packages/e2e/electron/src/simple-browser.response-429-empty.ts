import * as ResponseTest from './_responseTest.ts'

export const name = 'simple-browser.response-429-empty'

export const test = async ({ electronApp, expect, page }: ResponseTest.ElectronTestContext): Promise<void> => {
  await ResponseTest.verifyResponse(
    { electronApp, expect, page },
    {
      expectedText: '',
      headers: { 'retry-after': '60' },
      statusCode: 429,
    },
  )
}
