import * as ViewletRegistry from '@lvce-editor/viewlet-registry'
import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'

export const { dispose, get, set, wrapGetter, wrapSerialCommand } = ViewletRegistry.create<BrowserViewState>()
