const { contextBridge, ipcRenderer } = require('electron');

/**
 * Puente mínimo entre la SPA y Electron.
 * No expone Node ni el objeto ipcRenderer completo.
 */
contextBridge.exposeInMainWorld('sgvtiDesktop', {
    esEscritorio: true,
    imprimir: () => ipcRenderer.invoke('imprimir')
});
