import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_gestureCases.ts'

export const name = 'simple-browser.gesture-mouse-cancels'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'mouse-cancels')
