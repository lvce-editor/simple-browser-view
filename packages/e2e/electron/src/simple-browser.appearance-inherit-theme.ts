import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_appearanceCases.ts'

export const name = 'simple-browser.appearance-inherit-theme'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'inherit-theme')
