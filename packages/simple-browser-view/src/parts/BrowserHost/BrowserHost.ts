import * as ParentRpc from '../ParentRpc/ParentRpc.ts'
import * as SimpleBrowserHostCommand from '../SimpleBrowserHostCommand/SimpleBrowserHostCommand.ts'

export interface PreviewBounds {
  readonly height: number
  readonly width: number
  readonly x: number
  readonly y: number
}

export interface MaterializedPreview {
  readonly previewUid: number
  readonly title: string
}

export interface ExtensionView {
  readonly title: string
}

export const invokeRendererProcess = async (method: string, ...params: readonly unknown[]): Promise<unknown> => {
  return ParentRpc.invoke(SimpleBrowserHostCommand.InvokeRendererProcess, method, ...params)
}

export const executeViewletCommand = async (uid: number, command: string, ...params: readonly unknown[]): Promise<void> => {
  await ParentRpc.invoke('Viewlet.executeViewletCommand', uid, command, ...params)
}

export const execute = async (command: string, ...params: readonly unknown[]): Promise<unknown> => {
  return ParentRpc.invoke(command, ...params)
}

export const focusWindow = async (): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.FocusWindow)
}

export const getFocusKey = async (): Promise<number> => {
  const focusKey = await ParentRpc.invoke(SimpleBrowserHostCommand.GetFocusKey)
  return typeof focusKey === 'number' ? focusKey : 0
}

export const setFocus = async (focusKey: number, uid: number): Promise<void> => {
  await ParentRpc.invoke('Focus.setFocus', focusKey, undefined, uid, 'SimpleBrowser')
}

export const isFocusedInstance = async (uid: number): Promise<boolean> => {
  return (await ParentRpc.invoke(SimpleBrowserHostCommand.IsFocusedInstance, uid)) === true
}

export const shouldFocusAfterFullWidth = async (uid: number): Promise<boolean> => {
  return (await ParentRpc.invoke(SimpleBrowserHostCommand.ShouldFocusAfterFullWidth, uid)) === true
}

export const setTabDragging = async (uid: number, isDraggingTab: boolean): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.SetTabDragging, uid, isDraggingTab)
}

export const emitTitleUpdated = async (uid: number, title: string): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.EmitTitleUpdated, uid, title)
}

export const disposeFullWidth = async (uid: number): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.DisposeFullWidth, uid)
}

export const getColorThemeCss = async (): Promise<string> => {
  const css = await ParentRpc.invoke(SimpleBrowserHostCommand.GetColorThemeCss)
  return typeof css === 'string' ? css : ''
}

export const getExtensionView = async (viewId: string): Promise<ExtensionView | undefined> => {
  const view = (await ParentRpc.invoke(SimpleBrowserHostCommand.GetExtensionView, viewId)) as ExtensionView | undefined
  return view ?? undefined
}

// Preview tabs are child viewlets (HTML preview, extension views, iframes) owned by the renderer worker.
export const materializePreview = async (
  parentUid: number,
  iframeSrc: string,
  bounds: PreviewBounds,
  isSelectedTab: boolean,
): Promise<MaterializedPreview> => {
  return ParentRpc.invoke(SimpleBrowserHostCommand.MaterializePreview, parentUid, iframeSrc, bounds, isSelectedTab) as Promise<MaterializedPreview>
}

export const disposePreview = async (previewUid: number): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.DisposePreview, previewUid)
}

export const resizePreviews = async (previewUids: readonly number[], bounds: PreviewBounds): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.ResizePreviews, previewUids, bounds)
}

export const reloadPreview = async (previewUid: number, iframeSrc: string): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.ReloadPreview, previewUid, iframeSrc)
}

export const openBrowserContextMenu = async (x: number, y: number, entries: readonly unknown[], browserViewId: number): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.OpenBrowserContextMenu, x, y, entries, browserViewId)
}

export const showContextMenu = async (uid: number, menuId: number, x: number, y: number, ...args: readonly unknown[]): Promise<void> => {
  await ParentRpc.invoke('ContextMenu.show2', uid, menuId, x, y, ...args)
}

export const showContextMenuBelow = async (uid: number, menuId: number, x: number, y: number, ...args: readonly unknown[]): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.ShowContextMenuBelow, uid, menuId, x, y, ...args)
}

export const openDownloads = async (): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.OpenDownloads)
}
