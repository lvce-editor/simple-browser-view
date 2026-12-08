import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { mergeClassNames, text } from '@lvce-editor/virtual-dom-worker'
import type { LoginChallenge } from '../LoginChallenge/LoginChallenge.ts'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as HtmlInputType from '../HtmlInputType/HtmlInputType.ts'
import * as UiStrings from '../UiStrings/UiStrings.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

const loginInputClassName = mergeClassNames(ClassNames.InputBox, 'SimpleBrowserLoginInput')

const backdropNode: VirtualDomNode = {
  childCount: 1,
  className: 'SimpleBrowserLoginBackdrop',
  type: VirtualDomElements.Div,
}

const dialogNode: VirtualDomNode = {
  ariaLabel: UiStrings.SignInToWebsite,
  ariaModal: true,
  childCount: 4,
  className: 'SimpleBrowserLoginDialog',
  role: AriaRoles.Dialog,
  type: VirtualDomElements.Div,
}

const titleNode: VirtualDomNode = {
  childCount: 1,
  className: 'SimpleBrowserLoginTitle',
  type: VirtualDomElements.Div,
}

const originNode: VirtualDomNode = {
  childCount: 1,
  className: 'SimpleBrowserLoginOrigin',
  type: VirtualDomElements.Div,
}

const realmNode: VirtualDomNode = {
  childCount: 1,
  className: 'SimpleBrowserLoginRealm',
  type: VirtualDomElements.Div,
}

const labelNode: VirtualDomNode = {
  childCount: 2,
  className: 'SimpleBrowserLoginLabel',
  type: VirtualDomElements.Label,
}

const usernameInputNode: VirtualDomNode = {
  autocomplete: 'username',
  autoFocus: true,
  childCount: 0,
  className: loginInputClassName,
  name: 'username',
  required: true,
  type: VirtualDomElements.Input,
}

const passwordInputNode: VirtualDomNode = {
  autocomplete: 'current-password',
  childCount: 0,
  className: loginInputClassName,
  inputType: HtmlInputType.Password,
  name: 'password',
  required: true,
  type: VirtualDomElements.Input,
}

const actionsNode: VirtualDomNode = {
  childCount: 2,
  className: 'SimpleBrowserLoginActions',
  type: VirtualDomElements.Div,
}

const signInButtonNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.Button, ClassNames.ButtonPrimary),
  inputType: HtmlInputType.Submit,
  type: VirtualDomElements.Input,
  value: UiStrings.SignIn,
}

const cancelButtonClassName = mergeClassNames(ClassNames.Button, ClassNames.ButtonSecondary)

const getRealmLabel = (realm: string | undefined): string => {
  if (!realm) {
    return UiStrings.WebsiteRequiresCredentials
  }
  return UiStrings.realmRequiresCredentials(realm)
}

export const getBrowserLoginVirtualDom = (loginChallenge: LoginChallenge | undefined): readonly VirtualDomNode[] => {
  if (!loginChallenge) {
    return []
  }
  const { host, realm, requestId } = loginChallenge
  return [
    backdropNode,
    dialogNode,
    titleNode,
    text(UiStrings.SignInToWebsite),
    originNode,
    text(host || ''),
    realmNode,
    text(getRealmLabel(realm)),
    {
      childCount: 3,
      className: 'SimpleBrowserLoginForm',
      'data-requestId': requestId,
      onKeyDown: DomEventListenerFunctions.HandleSimpleBrowserLoginKeyDown,
      onSubmit: DomEventListenerFunctions.HandleSimpleBrowserLoginSubmit,
      type: VirtualDomElements.Form,
    },
    labelNode,
    text(UiStrings.Username),
    usernameInputNode,
    labelNode,
    text(UiStrings.Password),
    passwordInputNode,
    actionsNode,
    {
      childCount: 0,
      className: cancelButtonClassName,
      'data-requestId': requestId,
      inputType: HtmlInputType.Button,
      onClick: DomEventListenerFunctions.HandleSimpleBrowserLoginCancel,
      type: VirtualDomElements.Input,
      value: UiStrings.Cancel,
    },
    signInButtonNode,
  ]
}
