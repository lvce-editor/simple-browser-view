import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_tabsCases.ts'

export const name = 'simple-browser.tabs-close-background'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'close-background')
