import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'

// Login challenges belong to live native requests and must not be persisted or restored.
export const getComponentState = (state: BrowserViewState): BrowserViewState => {
  const { loginChallenges } = state
  return loginChallenges.length > 0 ? { ...state, loginChallenges: [] } : state
}

export const setComponentState = (currentState: BrowserViewState, state: unknown): BrowserViewState => {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    throw new TypeError('SimpleBrowser state must be an object')
  }
  const { addressValueVersion, inputValue: currentInputValue, uid: currentUid } = currentState
  const nextState = state as BrowserViewState
  const { inputValue, loginChallenges, uid } = nextState
  if (uid !== currentUid) {
    throw new Error(`SimpleBrowser state uid must remain ${currentUid}`)
  }
  const stateWithChallenges = Array.isArray(loginChallenges) ? nextState : { ...nextState, loginChallenges: [] }
  if (inputValue !== currentInputValue) {
    return { ...stateWithChallenges, addressValueVersion: addressValueVersion + 1 }
  }
  return stateWithChallenges
}
