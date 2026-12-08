export interface BrowserFindState {
  readonly findActiveMatch: number
  readonly findMatchCase: boolean
  readonly findMatches: number
  readonly findValue: string
  readonly findVisible: boolean
  readonly tabWidth?: number | undefined
}
