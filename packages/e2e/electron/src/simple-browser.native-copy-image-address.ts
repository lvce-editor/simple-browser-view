import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_nativeCases.ts'

export const name = 'simple-browser.native-copy-image-address'
export const test = async ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'copy-image-address')
