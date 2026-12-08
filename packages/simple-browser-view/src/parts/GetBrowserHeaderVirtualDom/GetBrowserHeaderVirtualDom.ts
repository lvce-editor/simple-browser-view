import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { mergeClassNames, text } from '@lvce-editor/virtual-dom-worker'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as HtmlInputType from '../HtmlInputType/HtmlInputType.ts'
import * as InputName from '../InputName/InputName.ts'
import * as UiStrings from '../UiStrings/UiStrings.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

export interface BrowserHeaderOptions {
  readonly canGoBack: boolean
  readonly canGoForward: boolean
  readonly fullWidth: boolean
  readonly inlineSuggestion: string
  readonly isDownloading: boolean
  readonly isLoading: boolean
  readonly showDownloadsButton: boolean
  readonly value: string
}

const headerNode: VirtualDomNode = {
  childCount: 3,
  className: ClassNames.SimpleBrowserHeader,
  type: VirtualDomElements.Div,
}

const buttonsLeftNode: VirtualDomNode = {
  childCount: 3,
  className: ClassNames.SimpleBrowserButtonsLeft,
  type: VirtualDomElements.Div,
}

const arrowLeftIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconArrowLeft),
  type: VirtualDomElements.Div,
}

const arrowRightIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconArrowRight),
  type: VirtualDomElements.Div,
}

const reloadButtonNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.IconButton,
  onClick: DomEventListenerFunctions.HandleClickReload,
  title: UiStrings.Reload,
  type: VirtualDomElements.Button,
}

const stopIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconClose),
  type: VirtualDomElements.Div,
}

const refreshIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconRefresh),
  type: VirtualDomElements.Div,
}

const addressInputNode: VirtualDomNode = {
  className: ClassNames.InputBox,
  enterKeyHint: 'Go',
  inputType: HtmlInputType.Url,
  name: InputName.SimpleBrowserAddress,
  onBlur: DomEventListenerFunctions.HandleBlurSimpleBrowserAddress,
  onFocus: DomEventListenerFunctions.HandleFocusSimpleBrowserAddress,
  onInput: DomEventListenerFunctions.HandleInput,
  type: VirtualDomElements.Input,
}

const inlineSuggestionPrefixNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.SimpleBrowserInlineSuggestionPrefix,
  type: VirtualDomElements.Span,
}

const inlineSuggestionSuffixNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.SimpleBrowserInlineSuggestionSuffix,
  type: VirtualDomElements.Span,
}

// The click listener is on the button so clicks on its padding also open the page externally.
const openExternalButtonNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.IconButton,
  onClick: DomEventListenerFunctions.HandleClickOpenExternal,
  title: UiStrings.OpenExternal,
  type: VirtualDomElements.Button,
}

const openExternalIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconLinkExternal),
  type: VirtualDomElements.Div,
}

const downloadIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconArrowDown),
  type: VirtualDomElements.Div,
}

const restoreIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconRestore),
  type: VirtualDomElements.Div,
}

const maximizeIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconMaximize),
  type: VirtualDomElements.Div,
}

const menuButtonNode: VirtualDomNode = {
  ariaLabel: UiStrings.CustomizeAndControl,
  childCount: 1,
  className: mergeClassNames(ClassNames.IconButton, ClassNames.SimpleBrowserMenuButton),
  onClick: DomEventListenerFunctions.HandleClickSimpleBrowserMenu,
  title: UiStrings.CustomizeAndControl,
  type: VirtualDomElements.Button,
}

const menuIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconEllipsis),
  type: VirtualDomElements.Div,
}

const getInlineSuggestionVirtualDom = (value: string, inlineSuggestion: string): readonly VirtualDomNode[] => {
  if (!inlineSuggestion) {
    return []
  }
  return [
    {
      ariaHidden: true,
      childCount: 2,
      className: ClassNames.SimpleBrowserInlineSuggestion,
      'data-value': inlineSuggestion,
      type: VirtualDomElements.Div,
    },
    inlineSuggestionPrefixNode,
    text(value),
    inlineSuggestionSuffixNode,
    text(inlineSuggestion.slice(value.length)),
  ]
}

const getDownloadsButtonVirtualDom = (showDownloadsButton: boolean, isDownloading: boolean): readonly VirtualDomNode[] => {
  if (!showDownloadsButton) {
    return []
  }
  return [
    {
      ariaLabel: UiStrings.Downloads,
      childCount: 1,
      className: mergeClassNames(
        ClassNames.IconButton,
        ClassNames.SimpleBrowserDownloadButton,
        isDownloading ? ClassNames.SimpleBrowserDownloadButtonDownloading : ClassNames.SimpleBrowserDownloadButtonComplete,
      ),
      onClick: DomEventListenerFunctions.HandleClickSimpleBrowserDownloads,
      title: UiStrings.Downloads,
      type: VirtualDomElements.Button,
    },
    downloadIconNode,
  ]
}

const fullWidthButtonClassName = mergeClassNames(ClassNames.IconButton, ClassNames.SimpleBrowserFullWidthButton)

const getFullWidthButtonVirtualDom = (fullWidth: boolean): readonly VirtualDomNode[] => {
  const label = fullWidth ? UiStrings.RestoreCodingLayout : UiStrings.ToggleFullWidth
  return [
    {
      ariaLabel: label,
      ariaPressed: fullWidth,
      childCount: 1,
      className: fullWidthButtonClassName,
      onClick: DomEventListenerFunctions.HandleClickSimpleBrowserFullWidth,
      title: UiStrings.withFullWidthShortcut(label),
      type: VirtualDomElements.Button,
    },
    fullWidth ? restoreIconNode : maximizeIconNode,
  ]
}

export const getBrowserHeaderVirtualDom = (options: BrowserHeaderOptions): readonly VirtualDomNode[] => {
  const { canGoBack, canGoForward, fullWidth, inlineSuggestion, isDownloading, isLoading, showDownloadsButton, value } = options
  return [
    headerNode,
    buttonsLeftNode,
    {
      childCount: 1,
      className: ClassNames.IconButton,
      disabled: !canGoBack,
      onClick: DomEventListenerFunctions.HandleClickBackward,
      title: UiStrings.Back,
      type: VirtualDomElements.Button,
    },
    arrowLeftIconNode,
    {
      childCount: 1,
      className: ClassNames.IconButton,
      disabled: !canGoForward,
      onClick: DomEventListenerFunctions.HandleClickForward,
      title: UiStrings.Forward,
      type: VirtualDomElements.Button,
    },
    arrowRightIconNode,
    reloadButtonNode,
    isLoading ? stopIconNode : refreshIconNode,
    {
      childCount: inlineSuggestion ? 2 : 1,
      className: ClassNames.SimpleBrowserAddressBar,
      noValidate: true,
      onSubmit: DomEventListenerFunctions.HandleSubmitSimpleBrowserAddress,
      type: VirtualDomElements.Form,
    },
    addressInputNode,
    ...getInlineSuggestionVirtualDom(value, inlineSuggestion),
    {
      childCount: 3 + (showDownloadsButton ? 1 : 0),
      className: ClassNames.SimpleBrowserButtonsRight,
      type: VirtualDomElements.Div,
    },
    openExternalButtonNode,
    openExternalIconNode,
    ...getDownloadsButtonVirtualDom(showDownloadsButton, isDownloading),
    ...getFullWidthButtonVirtualDom(fullWidth),
    menuButtonNode,
    menuIconNode,
  ]
}
