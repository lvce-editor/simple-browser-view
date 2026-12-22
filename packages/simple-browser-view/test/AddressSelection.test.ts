import { expect, test } from '@jest/globals'
import { commandMap } from '../src/parts/CommandMap/CommandMap.ts'

const value = 'https://example.com'

test('the renderer worker bridge shares selection behavior and preserves a restored range', () => {
  const getSelection = commandMap['SimpleBrowser.getAddressSelection']
  expect(getSelection(false, value)).toStrictEqual({ end: 0, start: 0 })
  expect(getSelection(true, value)).toStrictEqual({ end: value.length, start: 0 })
  expect(getSelection(true, value, false, { end: 8, start: 2 })).toStrictEqual({ end: 8, start: 2 })
})

test('focus leaves the caret after a query when suggestions are visible', () => {
  const getSelection = commandMap['SimpleBrowser.getAddressSelection']
  expect(getSelection(true, value, true)).toStrictEqual({ end: value.length, start: value.length })
})
