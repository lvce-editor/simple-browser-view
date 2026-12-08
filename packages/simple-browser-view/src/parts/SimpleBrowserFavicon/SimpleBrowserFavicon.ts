import * as Url from '../Url/Url.ts'

export interface TransferredFavicon {
  readonly bytes: Uint8Array<ArrayBuffer>
  readonly mimeType: string
  readonly url: string
}

const blobProtocol = 'blob:'

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> => Boolean(value) && typeof value === 'object'

export const create = (favicon: unknown): string => {
  if (!isObject(favicon) || !(favicon.bytes instanceof Uint8Array)) {
    return typeof favicon === 'string' ? favicon : ''
  }
  const mimeType = typeof favicon.mimeType === 'string' ? favicon.mimeType : ''
  const blob = new Blob([favicon.bytes as Uint8Array<ArrayBuffer>], { type: mimeType })
  return Url.createObjectUrl(blob)
}

export const getSource = (favicon: unknown): string => {
  if (isObject(favicon)) {
    return typeof favicon.url === 'string' ? favicon.url : ''
  }
  return typeof favicon === 'string' ? favicon : ''
}

export const dispose = (favicon: unknown): void => {
  if (typeof favicon === 'string' && favicon.startsWith(blobProtocol)) {
    Url.revokeObjectUrl(favicon)
  }
}
