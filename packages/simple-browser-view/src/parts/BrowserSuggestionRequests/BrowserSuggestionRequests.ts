interface Session {
  active: boolean
  readonly id: number
  providerStarted: boolean
  readonly tabId: number
  timer: ReturnType<typeof setTimeout> | undefined
  updateId: number
}

export type SuggestionRequest = (query: string) => Promise<readonly string[]>

export type ApplySuggestions = (id: number, results: readonly string[]) => unknown

const debounceMs = 150
const sessions = new Map<number, Session>()
const sequence = { value: 0 }

export const cancel = (uid: number): void => {
  const session = sessions.get(uid)
  if (!session) {
    return
  }
  if (session.timer !== undefined) {
    clearTimeout(session.timer)
    session.timer = undefined
  }
  session.active = false
}

export const dispose = (uid: number): void => {
  cancel(uid)
  sessions.delete(uid)
}

export const isCurrent = (uid: number, id: number, tabId: number): boolean => {
  const session = sessions.get(uid)
  return session?.active === true && session.id === id && session.tabId === tabId
}

export const beginUpdate = (uid: number, id: number, provider: boolean): number | undefined => {
  const session = sessions.get(uid)
  if (!session?.active || session.id !== id || (!provider && session.providerStarted)) {
    return undefined
  }
  if (provider) {
    session.providerStarted = true
  }
  session.updateId++
  return session.updateId
}

export const isCurrentUpdate = (uid: number, id: number, updateId: number | undefined): boolean => {
  const session = sessions.get(uid)
  return session?.active === true && session.id === id && session.updateId === updateId
}

const runRequest = async (uid: number, session: Session, query: string, request: SuggestionRequest, apply: ApplySuggestions): Promise<void> => {
  session.timer = undefined
  let results: readonly string[] = []
  try {
    results = await request(query)
  } catch {
    // Local matches and typed navigation remain available when the provider fails.
  }
  if (!isCurrent(uid, session.id, session.tabId)) {
    return
  }
  try {
    await apply(session.id, results)
  } catch (error) {
    console.error('[simple-browser-view] Failed to apply browser suggestions', error)
  }
}

export const begin = (uid: number, tabId: number, query: string, request: SuggestionRequest | undefined, apply: ApplySuggestions): number => {
  cancel(uid)
  sequence.value++
  const session: Session = { active: true, id: sequence.value, providerStarted: false, tabId, timer: undefined, updateId: 0 }
  sessions.set(uid, session)
  if (request) {
    session.timer = setTimeout(() => {
      void runRequest(uid, session, query, request, apply)
    }, debounceMs)
  }
  return session.id
}
