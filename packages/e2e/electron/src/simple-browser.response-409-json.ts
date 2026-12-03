import * as ResponseTest from './_responseTest.ts'

export const name = 'simple-browser.response-409-json'

export const test = async ({ electronApp, expect, page }: ResponseTest.ElectronTestContext): Promise<void> => {
  const body = '{"error":"conflict"}'
  await ResponseTest.verifyResponse(
    { electronApp, expect, page },
    {
      body,
      expectedText: body,
      headers: { 'content-type': 'application/json; charset=utf-8' },
      statusCode: 409,
    },
  )
}
