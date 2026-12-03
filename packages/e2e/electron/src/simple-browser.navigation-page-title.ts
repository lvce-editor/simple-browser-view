import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_navigationCases.ts'

export const name = 'simple-browser.navigation-page-title'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'page-title')
