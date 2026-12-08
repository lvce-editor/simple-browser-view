import * as Url from '../Url/Url.ts'

export const create = (bytes: Uint8Array<ArrayBuffer>): string => {
  const blob = new Blob([bytes], { type: 'image/png' })
  return Url.createObjectUrl(blob)
}

export const dispose = (snapshot: string): void => {
  if (snapshot) {
    Url.revokeObjectUrl(snapshot)
  }
}
