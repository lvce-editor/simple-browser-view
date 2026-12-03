import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_gestureCases.ts'

export const name = 'simple-browser.gesture-intervening-key'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'intervening-key')
