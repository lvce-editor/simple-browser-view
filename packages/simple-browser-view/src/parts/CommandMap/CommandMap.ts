import * as BrowserCommandMap from '../BrowserCommandMap/BrowserCommandMap.ts'
import { getAddressSelection } from '../GetAddressSelection/GetAddressSelection.ts'
import * as GetCommandIds from '../GetCommandIds/GetCommandIds.ts'
import { renderAddressEventListeners } from '../RenderAddressEventListeners/RenderAddressEventListeners.ts'
import * as Terminate from '../Terminate/Terminate.ts'

export const commandMap = {
  ...BrowserCommandMap.browserCommandMap,
  // Used by renderer-worker versions that still render the Simple Browser themselves.
  'SimpleBrowser.getAddressSelection': getAddressSelection,
  'SimpleBrowser.getCommandIds': GetCommandIds.getCommandIds,
  'SimpleBrowser.renderAddressEventListeners': renderAddressEventListeners,
  'SimpleBrowser.terminate': Terminate.terminate,
}
