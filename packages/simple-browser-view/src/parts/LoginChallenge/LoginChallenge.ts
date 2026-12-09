export interface LoginChallenge {
  readonly browserViewId?: number
  readonly host?: string
  readonly realm?: string
  readonly requestId: string
}
