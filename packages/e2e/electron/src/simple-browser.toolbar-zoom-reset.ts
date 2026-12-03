import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_toolbarCases.ts'

export const name = 'simple-browser.toolbar-zoom-reset'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'zoom-reset')
