import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_navigationCases.ts'

export const name = 'simple-browser.navigation-reload-preserves-url'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'reload-preserves-url')
