const { app, BrowserWindow, Menu, dialog, ipcMain, powerSaveBlocker, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { crearServidor } = require('./server');

const APP_ID = 've.gob.minpptrassi.srcvi';
// Puerto fijo: el origen (y por tanto el localStorage con la sesión) se conserva entre ejecuciones.
const PUERTO = Number(process.env.SGVTI_DESKTOP_PORT) || 45872;
const ORIGEN = `http://127.0.0.1:${PUERTO}`;
const KIOSCO = process.argv.includes('--kiosk') || process.argv.includes('--kiosco');
const RUTA_WEB = path.join(__dirname, '..', 'dist', 'sakai-ng', 'browser');
const INDEX = path.join(RUTA_WEB, 'index.html');
const ICONO = path.join(__dirname, '..', 'build', 'icon.png');

let ventana = null;
let servidor = null;
let bloqueoEnergia = null;

function esNavegacionInterna(url) {
    try {
        return new URL(url).origin === ORIGEN;
    } catch {
        return false;
    }
}

async function crearVentana() {
    ventana = new BrowserWindow({
        width: KIOSCO ? 1920 : 1366,
        height: KIOSCO ? 1080 : 768,
        show: false,
        autoHideMenuBar: true,
        backgroundColor: '#0d2f66',
        fullscreen: KIOSCO,
        kiosk: KIOSCO,
        icon: fs.existsSync(ICONO) ? ICONO : undefined,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            spellcheck: false
        }
    });

    ventana.once('ready-to-show', () => ventana.show());

    // Los enlaces externos se abren en el navegador del sistema, nunca dentro de la app.
    ventana.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
    });

    ventana.webContents.on('will-navigate', (evento, url) => {
        if (!esNavegacionInterna(url)) {
            evento.preventDefault();

            if (/^https?:/i.test(url)) {
                shell.openExternal(url);
            }
        }
    });

    await ventana.loadURL(`${ORIGEN}/sgvti/${KIOSCO ? 'turnos' : 'login'}`);
}

async function iniciar() {
    app.setAppUserModelId(APP_ID);
    Menu.setApplicationMenu(null);

    if (!fs.existsSync(INDEX)) {
        dialog.showErrorBox('SRCVI', 'No se encontró la aplicación web compilada.\n\nEjecuta "npm run build" en Frontend antes de abrir la versión de escritorio.');
        app.quit();
        return;
    }

    try {
        servidor = await crearServidor(RUTA_WEB, PUERTO);
    } catch (error) {
        const detalle = error && error.code === 'EADDRINUSE' ? `El puerto ${PUERTO} ya está en uso. Cierra la otra instancia de SRCVI e inténtalo de nuevo.` : String(error);
        dialog.showErrorBox('SRCVI', `No se pudo iniciar el servicio local.\n\n${detalle}`);
        app.quit();
        return;
    }

    // La aplicación no necesita cámara, micrófono, notificaciones ni geolocalización.
    session.defaultSession.setPermissionRequestHandler((_webContents, _permiso, callback) => callback(false));

    if (KIOSCO) {
        bloqueoEnergia = powerSaveBlocker.start('prevent-display-sleep');
    }

    await crearVentana();
}

ipcMain.handle('imprimir', async () => {
    if (!ventana || ventana.isDestroyed()) {
        return false;
    }

    return new Promise((resolve) => {
        ventana.webContents.print(
            {
                silent: true,
                printBackground: true,
                margins: { marginType: 'none' }
            },
            (exito) => resolve(Boolean(exito))
        );
    });
});

if (!app.requestSingleInstanceLock()) {
    app.quit();
} else {
    app.on('second-instance', () => {
        if (!ventana) {
            return;
        }
        if (ventana.isMinimized()) {
            ventana.restore();
        }
        ventana.show();
        ventana.focus();
    });

    app.whenReady().then(iniciar);

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            crearVentana();
        }
    });

    app.on('window-all-closed', () => app.quit());

    app.on('before-quit', () => {
        if (bloqueoEnergia !== null) {
            powerSaveBlocker.stop(bloqueoEnergia);
            bloqueoEnergia = null;
        }
        if (servidor) {
            servidor.close();
            servidor = null;
        }
    });
}
