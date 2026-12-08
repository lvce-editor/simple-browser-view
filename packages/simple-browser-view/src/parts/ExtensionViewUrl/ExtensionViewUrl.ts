const prefix = 'extension-view:///'

export const isExtensionViewUrl = (url: unknown): url is string => typeof url === 'string' && url.startsWith(prefix)

export const encode = (viewId: string): string => `${prefix}${encodeURIComponent(viewId)}`

export const decode = (url: string): string => {
  if (!isExtensionViewUrl(url)) {
    throw new Error('Invalid extension view URL')
  }
  return decodeURIComponent(url.slice(prefix.length))
}
