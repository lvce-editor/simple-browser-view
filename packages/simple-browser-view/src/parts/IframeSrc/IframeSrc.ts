export interface SearchShortcut {
  readonly prefix: string
  readonly url: string
}

const isValidHttpUrl = (value: string): boolean => {
  if (!value.startsWith('http:') && !value.startsWith('https:')) {
    return false
  }
  if (!URL.canParse(value)) {
    return false
  }
  const { protocol } = new URL(value)
  return protocol === 'http:' || protocol === 'https:'
}

// TODO add preference option for search engine
const createSearchUrl = (input: string): string => {
  const params = new URLSearchParams({ q: input })
  return `https://www.google.com/search?${params.toString()}`
}

const isValidFileUrl = (input: string): boolean => input.startsWith('file://')

const isValidFilePath = (input: string): boolean => input.startsWith('/')

const isLocalHostUrlWithOutHttp = (input: string): boolean => input.startsWith('localhost:')

const findShortcut = (input: string, shortcuts: readonly SearchShortcut[]): SearchShortcut | undefined => {
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- shortcuts come from user settings, which are not validated at runtime
  return shortcuts.find((shortcut) => shortcut && shortcut.prefix === input && typeof shortcut.url === 'string')
}

const hasInnerDot = (input: string): boolean => {
  const dotIndex = input.indexOf('.')
  return dotIndex !== -1 && dotIndex !== input.length - 1
}

export const isSearchInput = (input: unknown, shortcuts: readonly SearchShortcut[] = []): boolean => {
  if (
    typeof input !== 'string' ||
    input.trim().length === 0 ||
    findShortcut(input, shortcuts) ||
    isValidHttpUrl(input) ||
    isValidFileUrl(input) ||
    isLocalHostUrlWithOutHttp(input) ||
    isValidFilePath(input)
  ) {
    return false
  }
  return !hasInnerDot(input)
}

export const toIframeSrc = (input: string, shortcuts: readonly SearchShortcut[] = []): string => {
  const trimmedInput = input.trim()
  const shortcut = findShortcut(trimmedInput, shortcuts)
  if (shortcut) {
    return shortcut.url
  }
  if (isValidHttpUrl(trimmedInput) || isValidFileUrl(trimmedInput)) {
    return trimmedInput
  }
  if (isLocalHostUrlWithOutHttp(trimmedInput)) {
    return `http://${trimmedInput}`
  }
  if (isValidFilePath(trimmedInput)) {
    return `file://${trimmedInput}`
  }
  if (hasInnerDot(trimmedInput)) {
    return `https://${trimmedInput}`
  }
  return createSearchUrl(trimmedInput)
}
