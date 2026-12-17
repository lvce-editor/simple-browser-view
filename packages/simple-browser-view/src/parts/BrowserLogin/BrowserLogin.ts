import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import type { LoginChallenge } from '../LoginChallenge/LoginChallenge.ts'
import * as BrowserOverlay from '../BrowserOverlay/BrowserOverlay.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'
import * as OverlayId from '../OverlayId/OverlayId.ts'

interface Credentials {
  readonly password: string
  readonly username: string
}

export const handleLogin = async (state: BrowserViewState, browserViewId: unknown, challenge: LoginChallenge): Promise<BrowserViewState> => {
  const { loginChallenges, tabs } = state
  const actualBrowserViewId = Number(browserViewId)
  if (tabs.every((tab) => tab.browserViewId !== actualBrowserViewId)) {
    await ElectronWebContentsViewFunctions.cancelLogin(challenge.requestId)
    return state
  }
  if (loginChallenges.some((pending) => pending.requestId === challenge.requestId)) {
    return state
  }
  const shouldShowOverlay = loginChallenges.length === 0
  const nextState: BrowserViewState = {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
    ...state,
    loginChallenges: [...loginChallenges, { ...challenge, browserViewId: actualBrowserViewId }],
  }
  return shouldShowOverlay ? BrowserOverlay.showOverlay(nextState, OverlayId.Login) : nextState
}

const settleLogin = async (state: BrowserViewState, requestId: string, credentials: Credentials | undefined): Promise<BrowserViewState> => {
  const { loginChallenges: challenges } = state
  if (challenges.every((pending) => pending.requestId !== requestId)) {
    return state
  }
  await (credentials
    ? ElectronWebContentsViewFunctions.acceptLogin(requestId, credentials.username, credentials.password)
    : ElectronWebContentsViewFunctions.cancelLogin(requestId))
  const loginChallenges = challenges.filter((pending) => pending.requestId !== requestId)
  // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
  const nextState = { ...state, loginChallenges }
  return loginChallenges.length === 0 ? BrowserOverlay.hideOverlay(nextState, OverlayId.Login) : nextState
}

export const submitLogin = async (state: BrowserViewState, requestId: string, username: string, password: string): Promise<BrowserViewState> => {
  if (!username || !password) {
    return state
  }
  return settleLogin(state, requestId, { password, username })
}

export const cancelLogin = async (state: BrowserViewState, requestId: string): Promise<BrowserViewState> => settleLogin(state, requestId, undefined)

export const cancelLoginOnEscape = async (state: BrowserViewState, requestId: string, key: string): Promise<BrowserViewState> =>
  key === 'Escape' ? cancelLogin(state, requestId) : state
