import type { ElectronTestContext } from './_responseTest.ts'
import { run as verifyBrowserScenario } from './_workspaceCases.ts'

export const name = 'simple-browser.workspace-resize-restore'
export const test = ({ electronApp, expect, page }: ElectronTestContext): Promise<void> =>
  verifyBrowserScenario({ electronApp, expect, page }, 'resize-restore')
