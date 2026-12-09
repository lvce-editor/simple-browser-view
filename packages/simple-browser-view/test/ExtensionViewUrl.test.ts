import { expect, test } from '@jest/globals'
import * as ExtensionViewUrl from '../src/parts/ExtensionViewUrl/ExtensionViewUrl.ts'

test('view ids round trip through extension view urls', () => {
  const url = ExtensionViewUrl.encode('sample.view/with space')
  expect(url).toBe('extension-view:///sample.view%2Fwith%20space')
  expect(ExtensionViewUrl.isExtensionViewUrl(url)).toBe(true)
  expect(ExtensionViewUrl.decode(url)).toBe('sample.view/with space')
})

test('rejects urls that are not extension view urls', () => {
  expect(ExtensionViewUrl.isExtensionViewUrl('https://example.com')).toBe(false)
  expect(() => ExtensionViewUrl.decode('https://example.com')).toThrow('Invalid extension view URL')
})
