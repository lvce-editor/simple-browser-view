// Renderer worker commands that give the Simple Browser worker access to services owned by the renderer worker.
export const CreateWebContentsView = 'SimpleBrowserHost.createWebContentsView'
export const DisposeWebContentsView = 'SimpleBrowserHost.disposeWebContentsView'
export const GetKeyValue = 'SimpleBrowserHost.getKeyValue'
export const InvokeEmbedsWorker = 'SimpleBrowserHost.invokeEmbedsWorker'
export const InvokeSharedProcess = 'SimpleBrowserHost.invokeSharedProcess'
export const ReleaseWebContentsView = 'SimpleBrowserHost.releaseWebContentsView'
export const SetKeyValue = 'SimpleBrowserHost.setKeyValue'
