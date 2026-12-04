const { app, BrowserWindow, Menu, dialog, ipcMain, powerSaveBlocker, session, shell, safeStorage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { crearServidor } = require('./server');

const APP_ID = 've.gob.mpppst.srcvi';
// Puerto fijo: el origen (y por tanto el localStorage con la sesión) se conserva entre ejecuciones.
const PUERTO = Number(process.env.SGVTI_DESKTOP_PORT) || 45872;
const ORIGEN = `http://127.0.0.1:${PUERTO}`;
const KIOSCO = process.argv.includes('--kiosk') || process.argv.includes('--kiosco');
const RUTA_WEB = path.join(__dirname, '..', 'dist', 'sakai-ng', 'browser');
const INDEX = path.join(RUTA_WEB, 'index.html');
const ICONO = path.join(__dirname, '..', 'build', 'icon.png');
const PERMISOS_PERMITIDOS = new Set(['fullscreen', 'automatic-fullscreen']);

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

function estadoPantallaCompleta() {
    if (!ventana || ventana.isDestroyed()) {
        return { pantallaCompleta: false, kiosco: false };
    }

    return {
        pantallaCompleta: ventana.isFullScreen() || ventana.isKiosk(),
        kiosco: ventana.isKiosk()
    };
}

function notificarPantallaCompleta() {
    if (ventana && !ventana.isDestroyed()) {
        ventana.webContents.send('ventana:pantalla-completa-cambiada', estadoPantallaCompleta());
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

    // Mantiene sincronizado el botón del monitor cuando la ventana cambia de estado
    // (por ejemplo, con F11 o al salir del modo kiosco).
    ventana.on('enter-full-screen', notificarPantallaCompleta);
    ventana.on('leave-full-screen', notificarPantallaCompleta);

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

    // En modo normal se abre la raíz: si ya hay una sesión guardada, el
    // authGuard entra directo a la vista del rol. Si no, redirige al login.
    await ventana.loadURL(`${ORIGEN}/sgvti/${KIOSCO ? 'turnos' : ''}`);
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
    // Solo se permite pantalla completa al contenido servido por la propia app.
    session.defaultSession.setPermissionRequestHandler((webContents, permiso, callback, details) => {
        const url = (details && details.requestingUrl) || (webContents && webContents.getURL()) || '';
        callback(PERMISOS_PERMITIDOS.has(permiso) && esNavegacionInterna(url));
    });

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

// Acceso recordado (credenciales) protegido con safeStorage (DPAPI en Windows).
const rutaAccesoRecordadas = () => path.join(app.getPath('userData'), 'acceso-recordado.bin');

ipcMain.handle('acceso:leer', async () => {
    try {
        const datos = await fs.promises.readFile(rutaAccesoRecordadas());

        if (!safeStorage.isEncryptionAvailable()) {
            return null;
        }

        const credenciales = JSON.parse(safeStorage.decryptString(datos));

        if (!credenciales || typeof credenciales !== 'object') {
            return null;
        }

        return {
            snacionalidad: String(credenciales.snacionalidad ?? 'V'),
            ncedulaIdent: Number(credenciales.ncedulaIdent),
            saliasFuncionario: String(credenciales.saliasFuncionario ?? ''),
            password: String(credenciales.password ?? '')
        };
    } catch (error) {
        // Sin archivo cifrado o con datos corruptos: se asume que no hay acceso recordado.
        if (error && error.code !== 'ENOENT') {
            console.warn('No se pudo leer el acceso recordado:', error.message || error);
        }
        return null;
    }
});

ipcMain.handle('acceso:guardar', async (_evento, credenciales) => {
    const datos = {
        snacionalidad: String(credenciales?.snacionalidad ?? 'V'),
        ncedulaIdent: Number(credenciales?.ncedulaIdent),
        saliasFuncionario: String(credenciales?.saliasFuncionario ?? ''),
        password: String(credenciales?.password ?? '')
    };

    if (!safeStorage.isEncryptionAvailable()) {
        throw new Error('El cifrado del sistema no está disponible.');
    }

    const cifrado = safeStorage.encryptString(JSON.stringify(datos));
    const ruta = rutaAccesoRecordadas();
    const rutaTemporal = `${ruta}.tmp`;

    // La carpeta de datos puede no existir todavía en equipos recién configurados.
    await fs.promises.mkdir(path.dirname(ruta), { recursive: true });
    await fs.promises.writeFile(rutaTemporal, cifrado, { mode: 0o600 });

    try {
        // Escritura atómica: evita dejar un archivo corrupto si la app se cierra
        // o el antivirus interrumpe la operación.
        await fs.promises.rename(rutaTemporal, ruta);
    } catch (error) {
        // En Windows, rename puede fallar si el archivo destino ya existe.
        if (error && ['EEXIST', 'EPERM', 'ENOTEMPTY'].includes(error.code)) {
            await fs.promises.rm(ruta, { force: true });
            await fs.promises.rename(rutaTemporal, ruta);
        } else {
            await fs.promises.rm(rutaTemporal, { force: true });
            throw error;
        }
    }
});

ipcMain.handle('acceso:eliminar', async () => {
    await fs.promises.rm(rutaAccesoRecordadas(), { force: true });
});

ipcMain.handle('ventana:estado-pantalla-completa', () => estadoPantallaCompleta());

ipcMain.handle('ventana:alternar-pantalla-completa', () => {
    if (!ventana || ventana.isDestroyed()) {
        return { pantallaCompleta: false, kiosco: false };
    }

    if (ventana.isKiosk()) {
        // En modo kiosco la API web de Fullscreen no puede salir del kiosco:
        // se desactiva el kiosco y se vuelve a una ventana normal.
        ventana.setKiosk(false);
        ventana.setFullScreen(false);
    } else {
        ventana.setFullScreen(!ventana.isFullScreen());
    }

    notificarPantallaCompleta();
    return estadoPantallaCompleta();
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
