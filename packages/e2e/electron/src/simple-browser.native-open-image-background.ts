import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_nativeCases.ts'

export const name = 'simple-browser.native-open-image-background'
export const test = async ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'open-image-background')
