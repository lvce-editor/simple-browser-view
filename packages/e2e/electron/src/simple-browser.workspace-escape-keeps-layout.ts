import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_workspaceCases.ts'

export const name = 'simple-browser.workspace-escape-keeps-layout'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'escape-keeps-layout')
