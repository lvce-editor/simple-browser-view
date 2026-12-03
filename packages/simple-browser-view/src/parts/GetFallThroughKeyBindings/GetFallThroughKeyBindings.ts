import * as WhenExpression from '../WhenExpression/WhenExpression.ts'

export interface KeyBinding {
  readonly key: number | string
  readonly when?: number
}

const isFallThroughKeyBinding = (keyBinding: KeyBinding): boolean => {
  return !keyBinding.when || keyBinding.when == WhenExpression.BrowserElectron
}

const getKey = (keyBinding: KeyBinding): KeyBinding['key'] => {
  return keyBinding.key
}

export const getFallThroughKeyBindings = (keyBindings: readonly KeyBinding[]): readonly KeyBinding['key'][] => {
  const fallThroughKeyBindings = keyBindings.filter(isFallThroughKeyBinding)
  const keys = fallThroughKeyBindings.map(getKey)
  return keys
}
