import type { BrowserViewStats } from '../BrowserViewStats/BrowserViewStats.ts'
import * as EmbedsWorker from '../EmbedsWorker/EmbedsWorker.ts'
import * as GetWindowZoomLevel from '../GetWindowZoomLevel/GetWindowZoomLevel.ts'
import * as SharedProcess from '../SharedProcess/SharedProcess.ts'

export interface SetIframeSrcResult {
  readonly newTitle?: string
}

export const resizeWebContentsView = async (id: number, x: number, y: number, width: number, height: number): Promise<void> => {
  const zoomLevel = await GetWindowZoomLevel.getWindowZoomLevel()
  const zoomValue = 1.2 ** zoomLevel
  return EmbedsWorker.invoke(
    'ElectronWebContentsView.resizeWebContentsView',
    id,
    Math.round(x * zoomValue),
    Math.round(y * zoomValue),
    Math.round(width * zoomValue),
    Math.round(height * zoomValue),
  )
}

export const setIframeSrc = async (id: number, iframeSrc: string): Promise<SetIframeSrcResult | undefined> => {
  return EmbedsWorker.invoke<SetIframeSrcResult | undefined>('ElectronWebContentsView.setIframeSrc', id, iframeSrc)
}

export const setAudioMuted = (id: number, muted: boolean): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.setAudioMuted', id, muted)
}

export const focus = (id: number): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.focus', id)
}

export const openDevtools = (id: number): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.openDevtools', id)
}

export const toggleDevTools = (id: number): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.toggleDevTools', id)
}

export const setZoomLevel = (id: number, zoomLevel: number): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.setZoomLevel', id, zoomLevel)
}

export const reload = (id: number): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.reload', id)
}

// Resolves whether the page can still go forward.
export const forward = (id: number): Promise<unknown> => {
  return EmbedsWorker.invoke<unknown>('ElectronWebContentsView.forward', id)
}

export const backward = (id: number): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.backward', id)
}

export const cancelNavigation = (id: number): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.cancelNavigation', id)
}

export const capturePage = (id: number): Promise<unknown> => {
  return EmbedsWorker.invoke<unknown>('ElectronWebContentsView.capturePage', id)
}

export const show = (id: number): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.show', id)
}

export const hide = (id: number): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.hide', id)
}

export const inspectElement = (id: number, x: number, y: number): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.inspectElement', id, x, y)
}

export const copyImageAt = (id: number, x: number, y: number): Promise<unknown> => {
  return SharedProcess.invoke<unknown>('ElectronContextMenu.copyImage', id, x, y)
}

export const setFallthroughKeyBindings = (id: number, fallthroughKeyBindings: readonly (number | string)[]): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.setFallthroughKeyBindings', id, fallthroughKeyBindings)
}

export const getStats = (id: number, includeMemory: boolean = false): Promise<BrowserViewStats> => {
  return EmbedsWorker.invoke<BrowserViewStats>('ElectronWebContentsView.getStats', id, includeMemory)
}

export const getDomTree = (id: number): Promise<unknown> => {
  return EmbedsWorker.invoke<unknown>('ElectronWebContentsView.getDomTree', id)
}

export const insertCss = (id: number, css: string): Promise<unknown> => {
  return EmbedsWorker.invoke<unknown>('ElectronWebContentsView.insertCss', id, css)
}

export const insertJavaScript = <Result = unknown>(id: number, code: string, userGesture: boolean = false): Promise<Result> => {
  return EmbedsWorker.invoke<Result>('ElectronWebContentsView.insertJavaScript', id, code, userGesture)
}

export const passwords = (id: number, action: string): Promise<unknown> => {
  return EmbedsWorker.invoke<unknown>('ElectronWebContentsView.passwords', id, action)
}

export const acceptLogin = (requestId: string, username: string, password: string): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.acceptLogin', requestId, username, password)
}

export const cancelLogin = (requestId: string): Promise<void> => {
  return EmbedsWorker.invoke('ElectronWebContentsView.cancelLogin', requestId)
}
