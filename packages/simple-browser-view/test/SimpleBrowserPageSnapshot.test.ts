import { beforeEach, expect, jest, test } from '@jest/globals'

jest.unstable_mockModule('../src/parts/ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts', () => ({
  insertJavaScript: jest.fn(),
}))

const ElectronWebContentsViewFunctions = await import('../src/parts/ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts')
const SimpleBrowserPageSnapshot = await import('../src/parts/SimpleBrowserPageSnapshot/SimpleBrowserPageSnapshot.ts')
const { VirtualDomElements } = await import('@lvce-editor/virtual-dom-worker')

beforeEach(() => {
  jest.resetAllMocks()
})

test('captures a page as virtual dom and stylesheet text', async () => {
  jest.mocked(ElectronWebContentsViewFunctions.insertJavaScript).mockResolvedValue({
    css: '.card { color: red; }',
    dom: {
      attributes: { className: 'theme-dark' },
      children: [
        {
          attributes: {},
          children: [
            {
              attributes: { className: 'card', id: 'main' },
              children: [{ text: 'Hello', type: '#text' }],
              type: 'article',
            },
          ],
          type: 'body',
        },
      ],
      type: 'html',
    },
    url: 'https://docs.example.com/guide',
  })

  await expect(SimpleBrowserPageSnapshot.capture(12)).resolves.toStrictEqual({
    css: '.card { color: red; }',
    dom: [
      {
        childCount: 1,
        className: 'SimpleBrowserPreviewDocument theme-dark',
        type: VirtualDomElements.Html,
      },
      {
        childCount: 1,
        className: 'SimpleBrowserPreviewBody',
        type: VirtualDomElements.Div,
      },
      {
        childCount: 1,
        className: 'card',
        id: 'main',
        type: VirtualDomElements.Article,
      },
      {
        childCount: 0,
        text: 'Hello',
        type: VirtualDomElements.Text,
      },
    ],
    key: 'webcontents-snapshot-example-com',
  })
  expect(ElectronWebContentsViewFunctions.insertJavaScript).toHaveBeenCalledWith(12, expect.stringContaining('document.adoptedStyleSheets'))
  expect(ElectronWebContentsViewFunctions.insertJavaScript).toHaveBeenCalledWith(12, expect.stringContaining('document.documentElement'))
})

test('scopes captured css using native css nesting', () => {
  expect(SimpleBrowserPageSnapshot.getScopedCss('.card { color: red; }')).toBe('.SimpleBrowserPreview {\n.card { color: red; }\n}')
})

test('uses a per-view stylesheet id', () => {
  expect(SimpleBrowserPageSnapshot.getStyleSheetId(42)).toBe('simple-browser-preview-42')
})
