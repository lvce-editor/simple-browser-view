import { expect, test } from '@jest/globals'
import { formatBytes } from '../src/parts/PrettyBytes/PrettyBytes.ts'

test.each([
  [0, '0 B'],
  [0.5, '0.5 B'],
  [999, '999 B'],
  [1000, '1 kB'],
  [1536, '1.54 kB'],
  [52_428_800, '52.4 MB'],
  [3_000_000_000, '3 GB'],
  [-1500, '-1.5 kB'],
])('formats %p as %p', (bytes, expected) => {
  expect(formatBytes(bytes)).toBe(expected)
})

test('rejects non-finite values', () => {
  expect(() => formatBytes(NaN)).toThrow(TypeError)
})
