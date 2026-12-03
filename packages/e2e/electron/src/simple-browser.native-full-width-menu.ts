import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_nativeCases.ts'

export const name = 'simple-browser.native-full-width-menu'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'full-width-menu')
