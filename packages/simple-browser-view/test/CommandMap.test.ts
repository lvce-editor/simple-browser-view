import { expect, test } from '@jest/globals'
import { commandMap as typedCommandMap } from '../src/parts/CommandMap/CommandMap.ts'

const commandMap: Readonly<Record<string, unknown>> = typedCommandMap

test('registers the worker viewlet lifecycle', () => {
  for (const name of [
    'create',
    'loadContent',
    'finishLoadContent',
    'diff2',
    'render2',
    'afterRender',
    'saveState',
    'dispose',
    'resize',
    'resizeEffect',
  ]) {
    expect(commandMap[`SimpleBrowser.${name}`]).toBeDefined()
  }
})

test('registers every command used by a dom event listener', async () => {
  const { renderBrowserEventListeners } = await import('../src/parts/RenderBrowserEventListeners/RenderBrowserEventListeners.ts')
  for (const listener of renderBrowserEventListeners()) {
    const [command] = listener.params
    expect(commandMap[`SimpleBrowser.${command}`]).toBeDefined()
  }
})

test('keeps the address helpers used by renderer worker builds that still render the browser', () => {
  expect(typedCommandMap['SimpleBrowser.getAddressSelection']).toBeDefined()
  expect(typedCommandMap['SimpleBrowser.renderAddressEventListeners']).toBeDefined()
})
