import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_toolbarCases.ts'

export const name = 'simple-browser.toolbar-open-external'
export const test = async ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'open-external')
