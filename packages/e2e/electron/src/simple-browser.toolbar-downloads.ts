import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_toolbarCases.ts'

export const name = 'simple-browser.toolbar-downloads'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'downloads')
