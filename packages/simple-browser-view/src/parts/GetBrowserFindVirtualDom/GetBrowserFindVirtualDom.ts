import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { mergeClassNames, text } from '@lvce-editor/virtual-dom-worker'
import type { BrowserFindState } from '../BrowserFindState/BrowserFindState.ts'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as HtmlInputType from '../HtmlInputType/HtmlInputType.ts'
import * as InputName from '../InputName/InputName.ts'
import * as UiStrings from '../UiStrings/UiStrings.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

const findNode: VirtualDomNode = {
  ariaLabel: UiStrings.FindInPage,
  childCount: 6,
  className: 'SimpleBrowserFind',
  role: AriaRoles.Search,
  type: VirtualDomElements.Div,
}

const countNode: VirtualDomNode = {
  ariaLive: 'polite',
  childCount: 1,
  className: 'SimpleBrowserFindCount',
  role: AriaRoles.Status,
  type: VirtualDomElements.Span,
}

const getIconNode = (icon: string): VirtualDomNode => ({
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, `MaskIcon${icon}`),
  type: VirtualDomElements.Div,
})

const getButtonVirtualDom = (label: string, name: string, listener: string, icon: string, pressed?: boolean): readonly VirtualDomNode[] => [
  {
    ariaLabel: label,
    childCount: 1,
    className: ClassNames.IconButton,
    name: `${InputName.SimpleBrowserFind}-${name}`,
    onClick: listener,
    title: label,
    type: VirtualDomElements.Button,
    ...(pressed !== undefined && { ariaPressed: pressed }),
  },
  getIconNode(icon),
]

const getCountLabel = (findValue: string, findMatches: number, findActiveMatch: number): string => {
  if (!findValue) {
    return ''
  }
  if (!findMatches) {
    return UiStrings.NoResults
  }
  return UiStrings.findCount(findActiveMatch, findMatches)
}

export const getBrowserFindVirtualDom = (state: BrowserFindState): readonly VirtualDomNode[] => {
  const { findActiveMatch, findMatchCase, findMatches, findValue } = state
  return [
    findNode,
    {
      ariaLabel: UiStrings.FindInPage,
      childCount: 0,
      className: ClassNames.InputBox,
      inputType: HtmlInputType.Text,
      name: InputName.SimpleBrowserFind,
      onInput: DomEventListenerFunctions.HandleSimpleBrowserFindInput,
      placeholder: UiStrings.FindInPage,
      type: VirtualDomElements.Input,
      value: findValue,
    },
    countNode,
    text(getCountLabel(findValue, findMatches, findActiveMatch)),
    ...getButtonVirtualDom(UiStrings.MatchCase, 'case', DomEventListenerFunctions.HandleSimpleBrowserFindCase, 'CaseSensitive', findMatchCase),
    ...getButtonVirtualDom(UiStrings.PreviousMatch, 'previous', DomEventListenerFunctions.HandleSimpleBrowserFindPrevious, 'ArrowUp'),
    ...getButtonVirtualDom(UiStrings.NextMatch, 'next', DomEventListenerFunctions.HandleSimpleBrowserFindNext, 'ArrowDown'),
    ...getButtonVirtualDom(UiStrings.CloseFind, 'close', DomEventListenerFunctions.HandleSimpleBrowserFindClose, 'Close'),
  ]
}
