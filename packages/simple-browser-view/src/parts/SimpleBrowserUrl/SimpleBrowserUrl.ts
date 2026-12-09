export const simpleBrowserHistoryUrl = 'simple-browser-history://'

export const isHistoryUrl = (url: unknown): boolean => typeof url === 'string' && url.startsWith(simpleBrowserHistoryUrl)
