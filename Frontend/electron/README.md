# SRCVI Escritorio (Electron)

Empaqueta `Frontend` como aplicación de Windows. La app web se sirve desde un
servidor local en `http://127.0.0.1:45872`, por lo que las rutas `/sgvti/...`
funcionan igual que en el navegador (incluido F5 y los deep links).

## Comandos

```bash
# Compilar Angular y abrir la app de escritorio
npm run desktop:dev

# Abrir en modo kiosco (Monitor de Salas) a pantalla completa
npm run desktop:kiosk

# Generar instalador NSIS + versión portable en release/
npm run desktop:build
```

Los artefactos quedan en `Frontend/release/`:

- `SRCVI-Instalador-<version>.exe` — instalador con acceso directo en
  escritorio y menú de inicio.
- `SRCVI-Portable-<version>.exe` — ejecutable único sin instalación.

## Requisitos

- Node 20 o superior para compilar.
- Windows 10/11 para el usuario final.

> Si después de `npm install` no existe `node_modules/electron/dist`, es porque
> npm 12 bloquea los scripts de instalación por política. Ejecuta manualmente:
>
> ```bash
> node node_modules/electron/install.js
> ```
- El instalador de Windows se puede generar tanto en Windows como en Linux
  (probado en WSL2) sin Wine ni Docker: `npm run desktop:build` aplica
  `scripts/patch-electron-builder-nsis.js`, que hace que `electron-builder`
  extraiga el desinstalador con su lector NSIS en JavaScript (`UninstallerReader`)
  en lugar de ejecutar el instalador con Wine.

> El parche vive en `node_modules`, así que se vuelve a aplicar solo cada vez
> que se ejecuta `npm run desktop:build`. Si actualizas `electron-builder` y el
> script avisa que no reconoce la versión, revisa ese archivo.

## Servidor de la API

La URL de la API se toma de `src/environments/environment.ts` y queda
compilada dentro del ejecutable:

```ts
export const environment = {
    production: true,
    apiUrl: 'http://172.17.1.83/sgvti/api'
};
```

Si cambia la dirección del servidor hay que ajustar ese archivo y volver a
ejecutar `npm run desktop:build`.

SignalR se conecta a `http://172.17.1.83/sgvti/api/hubs/turnos` desde el origen
`http://127.0.0.1:45872`. El backend responde con CORS `AllowAnyOrigin`, así que
no hace falta configuración adicional.

## Puertos y sesión

El servidor local usa el puerto fijo `45872` para que el `localStorage`
(token, tema, contador de llamadas) se conserve entre ejecuciones. Se puede
sobrescribir con la variable `SGVTI_DESKTOP_PORT`, pero cambiar el puerto
implica un origen distinto y obliga a iniciar sesión de nuevo.

## Acceso recordado

Todos los roles pueden marcar “Recordar acceso en este equipo”. Las credenciales
se guardan cifradas con `safeStorage` (DPAPI en Windows) en:

```
%APPDATA%\SRCVI\acceso-recordado.bin
```

Ese archivo está ligado al usuario de Windows y al equipo, no al ejecutable. Por
eso el portable no traslada el acceso recordado a otra máquina y las credenciales
tampoco se pueden descifrar con otra cuenta de Windows. Si se cambia la
contraseña desde la aplicación, las credenciales guardadas se eliminan para
evitar un inicio automático con la clave anterior.

La sesión también se conserva al cerrar y volver a abrir la aplicación. El login
de escritorio solicita un token de larga duración (`JwtSettings:DesktopExpirationHours`,
10 años por defecto) y la ventana principal abre `/sgvti/`, por lo que el
`authGuard` reutiliza el token guardado en `localStorage`. El botón “Cerrar
Sesión” sigue eliminando el token y devolviendo al login.

## Impresión

`preload.js` expone `window.sgvtiDesktop.imprimir()`, que imprime el ticket en
la impresora predeterminada de Windows sin abrir el diálogo. Si la app se abre
en un navegador normal, el frontend sigue usando `window.print()`.

## Kiosco (TV)

`npm run desktop:kiosk` abre directamente `/sgvti/turnos` en pantalla completa
y evita que la pantalla se apague. Para arrancar automáticamente, crear un
acceso directo a `SRCVI.exe` con el argumento `--kiosk`.

## Firma de código

Sin certificado de firma, Windows SmartScreen mostrará una advertencia al
instalar. Para producción conviene firmar el instalador con un certificado de
code signing y configurarlo en `electron-builder`.
