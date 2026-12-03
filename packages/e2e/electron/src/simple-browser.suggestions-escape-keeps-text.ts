import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_suggestionsCases.ts'

export const name = 'simple-browser.suggestions-escape-keeps-text'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'escape-keeps-text')
