import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { mergeClassNames, text } from '@lvce-editor/virtual-dom-worker'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as HtmlInputType from '../HtmlInputType/HtmlInputType.ts'
import * as InputName from '../InputName/InputName.ts'
import * as UiStrings from '../UiStrings/UiStrings.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

const newTabPageNode: VirtualDomNode = {
  childCount: 2,
  className: 'SimpleBrowserNewTabPage',
  type: VirtualDomElements.Main,
}

const brandNode: VirtualDomNode = {
  childCount: 2,
  className: 'SimpleBrowserNewTabBrand',
  type: VirtualDomElements.Div,
}

const brandMarkNode: VirtualDomNode = {
  ariaHidden: true,
  childCount: 0,
  className: 'SimpleBrowserNewTabBrandMark',
  type: VirtualDomElements.Div,
}

const brandTextNode: VirtualDomNode = {
  childCount: 1,
  type: VirtualDomElements.Span,
}

const searchFormNode: VirtualDomNode = {
  childCount: 1,
  className: 'SimpleBrowserNewTabSearch',
  noValidate: true,
  onSubmit: DomEventListenerFunctions.HandleSubmitSimpleBrowserAddress,
  role: AriaRoles.Search,
  type: VirtualDomElements.Form,
}

const searchBoxNode: VirtualDomNode = {
  childCount: 2,
  className: 'SimpleBrowserNewTabSearchBox',
  type: VirtualDomElements.Label,
}

const searchIconNode: VirtualDomNode = {
  ariaHidden: true,
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconSearch, 'SimpleBrowserNewTabSearchIcon'),
  type: VirtualDomElements.Div,
}

export const getBrowserNewTabVirtualDom = (value: string): readonly VirtualDomNode[] => {
  return [
    newTabPageNode,
    brandNode,
    brandMarkNode,
    brandTextNode,
    text(UiStrings.LoginBrand),
    searchFormNode,
    searchBoxNode,
    searchIconNode,
    {
      ariaLabel: UiStrings.SearchWithGoogle,
      autocomplete: 'off',
      className: 'SimpleBrowserNewTabSearchInput',
      inputType: HtmlInputType.Search,
      name: InputName.SimpleBrowserNewTabSearch,
      onBlur: DomEventListenerFunctions.HandleBlurSimpleBrowserAddress,
      onInput: DomEventListenerFunctions.HandleInput,
      placeholder: UiStrings.SearchWithGoogle,
      spellcheck: false,
      type: VirtualDomElements.Input,
      value,
    },
  ]
}
