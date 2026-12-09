import * as BrowserCommandMap from '../BrowserCommandMap/BrowserCommandMap.ts'

export const getCommandIds = (): readonly string[] => {
  return BrowserCommandMap.commandIds
}
