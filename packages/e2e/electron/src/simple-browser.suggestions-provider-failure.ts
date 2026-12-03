import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_suggestionsCases.ts'

export const name = 'simple-browser.suggestions-provider-failure'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'provider-failure')
