import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_nativeCases.ts'

export const name = 'simple-browser.native-editing-capabilities'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'editing-capabilities')
