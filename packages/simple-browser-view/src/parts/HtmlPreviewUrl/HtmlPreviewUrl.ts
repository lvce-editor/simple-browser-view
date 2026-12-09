const prefix = 'html-preview:///'
const fileUrlPrefix = 'file:///'
const memfsUrlPrefix = 'memfs://'

export const isHtmlPreviewUrl = (url: unknown): url is string => typeof url === 'string' && url.startsWith(prefix)

const encodeFileUrl = (uri: string): string => {
  const path = uri.slice(fileUrlPrefix.length)
  const encodedPath = encodeURIComponent(path).replaceAll('%2F', '/').replaceAll('%3A', ':')
  return `${prefix}file/${encodedPath}`
}

const encodeMemfsUrl = (uri: string): string => {
  const path = uri.slice(memfsUrlPrefix.length)
  const encodedPath = encodeURIComponent(path).replaceAll('%2F', '/')
  return `${prefix}memfs/${encodedPath}`
}

export const encode = (uri: string): string => {
  if (uri.startsWith(fileUrlPrefix)) {
    return encodeFileUrl(uri)
  }
  if (uri.startsWith(memfsUrlPrefix)) {
    return encodeMemfsUrl(uri)
  }
  return prefix + encodeURIComponent(uri)
}

export const decode = (url: string): string => {
  if (!isHtmlPreviewUrl(url)) {
    throw new Error('Invalid HTML preview URL')
  }
  const value = url.slice(prefix.length)
  if (value.startsWith('file/')) {
    return fileUrlPrefix + decodeURIComponent(value.slice('file/'.length))
  }
  if (value.startsWith('memfs/')) {
    return memfsUrlPrefix + decodeURIComponent(value.slice('memfs/'.length))
  }
  return decodeURIComponent(value)
}
