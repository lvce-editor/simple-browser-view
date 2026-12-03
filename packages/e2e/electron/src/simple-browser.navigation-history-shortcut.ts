import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_navigationCases.ts'

export const name = 'simple-browser.navigation-history-shortcut'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'history-shortcut')
