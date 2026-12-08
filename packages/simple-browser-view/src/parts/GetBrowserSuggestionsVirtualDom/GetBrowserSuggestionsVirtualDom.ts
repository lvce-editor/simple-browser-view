import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { mergeClassNames, text } from '@lvce-editor/virtual-dom-worker'
import type { BrowserSuggestion } from '../BrowserSuggestion/BrowserSuggestion.ts'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as UiStrings from '../UiStrings/UiStrings.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

const selectedSuggestionClassName = mergeClassNames(ClassNames.SimpleBrowserSuggestion, ClassNames.SimpleBrowserSuggestionSelected)

const searchIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconSearch, ClassNames.SimpleBrowserSuggestionIcon),
  type: VirtualDomElements.Div,
}

const getIconVirtualDom = (favicon: string | undefined): VirtualDomNode => {
  if (!favicon) {
    return searchIconNode
  }
  return {
    childCount: 0,
    className: ClassNames.SimpleBrowserSuggestionFavicon,
    crossOrigin: 'anonymous',
    draggable: false,
    src: favicon,
    type: VirtualDomElements.Img,
  }
}

const getSuggestionVirtualDom = (suggestion: BrowserSuggestion, selected: boolean): readonly VirtualDomNode[] => {
  const favicon = typeof suggestion === 'string' ? '' : suggestion.favicon
  const value = typeof suggestion === 'string' ? suggestion : suggestion.value
  return [
    {
      ariaSelected: selected,
      childCount: 2,
      className: selected ? selectedSuggestionClassName : ClassNames.SimpleBrowserSuggestion,
      'data-value': value,
      onClick: DomEventListenerFunctions.HandleClickSuggestion,
      onPointerDown: DomEventListenerFunctions.HandlePointerDownSimpleBrowserSuggestion,
      role: AriaRoles.Option,
      type: VirtualDomElements.Button,
    },
    getIconVirtualDom(favicon),
    text(value),
  ]
}

export const getBrowserSuggestionsVirtualDom = (
  suggestions: readonly BrowserSuggestion[],
  selectedSuggestionIndex: number,
): readonly VirtualDomNode[] => {
  if (suggestions.length === 0) {
    return []
  }
  const dom: VirtualDomNode[] = [
    {
      ariaLabel: UiStrings.SearchSuggestions,
      childCount: suggestions.length,
      className: ClassNames.SimpleBrowserSuggestions,
      role: AriaRoles.ListBox,
      type: VirtualDomElements.Div,
    },
  ]
  for (let index = 0; index < suggestions.length; index++) {
    dom.push(...getSuggestionVirtualDom(suggestions[index], index === selectedSuggestionIndex))
  }
  return dom
}
