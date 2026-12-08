const units = ['B', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']

// Matches the default output of the `pretty-bytes` package used by the renderer worker.
export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes)) {
    throw new TypeError(`Expected a finite number, got ${typeof bytes}: ${bytes}`)
  }
  const prefix = bytes < 0 ? '-' : ''
  const value = Math.abs(bytes)
  if (value < 1) {
    return `${prefix}${value} B`
  }
  const exponent = Math.min(Math.floor(Math.log10(value) / 3), units.length - 1)
  const scaled = Number((value / 1000 ** exponent).toPrecision(3))
  return `${prefix}${scaled} ${units[exponent]}`
}
