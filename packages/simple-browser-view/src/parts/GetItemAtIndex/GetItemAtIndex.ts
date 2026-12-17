/**
Index lookups can miss (for example a stale or out of range index from an event), so the result includes undefined.
*/
export const getItemAtIndex = <T>(items: readonly T[], index: number): T | undefined => {
  return items[index]
}
