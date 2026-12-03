import * as Preferences from '../Preferences/Preferences.ts'

export const getDefaultUrl = (): string => {
  return 'https://example.com'
}

export const getShortCuts = async (): Promise<readonly unknown[]> => {
  const pref = await Preferences.get<readonly unknown[]>('simpleBrowser.shortcuts')
  const shortcuts = pref || []
  return shortcuts
}
