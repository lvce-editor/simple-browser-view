import * as SharedProcess from '../SharedProcess/SharedProcess.ts'

const maximumSuggestions = 7

export const get = async (query: string): Promise<readonly string[]> => {
  const autoCompleteUrl = `https://suggestqueries.google.com/complete/search?client=chrome&hl=en&q=${encodeURIComponent(query)}`
  const json: unknown = await SharedProcess.invoke('ElectronNet.getJson', autoCompleteUrl)
  if (!Array.isArray(json) || !Array.isArray(json[1])) {
    return []
  }
  const suggestions: readonly unknown[] = json[1]
  return suggestions
    .filter((suggestion): suggestion is string => typeof suggestion === 'string' && suggestion.length > 0)
    .slice(0, maximumSuggestions)
}
