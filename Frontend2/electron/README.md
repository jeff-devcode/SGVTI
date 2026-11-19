# SRCV Escritorio (Electron)

Empaqueta `Frontend2` como aplicación de Windows. La app web se sirve desde un
servidor local en `http://127.0.0.1:45871`, por lo que las rutas `/sgvti2/...`
funcionan igual que en el navegador (incluido F5 y los deep links).

## Comandos

```bash
# Compilar Angular y abrir la app de escritorio
npm run desktop:dev

# Abrir en modo kiosco (Monitor de Salas)
npm run desktop:kiosk

# Generar instalador NSIS + versión portable en release/
npm run desktop:build
```

## Requisitos

- Node 20 o superior para compilar.
- Windows 10/11 para el usuario final.
- El instalador de Windows se puede generar tanto en Windows como en Linux
  (probado en WSL2) sin Wine ni Docker: `npm run desktop:build` aplica
  `scripts/patch-electron-builder-nsis.js`, que hace que `electron-builder`
  extraiga el desinstalador con su lector NSIS en JavaScript (`UninstallerReader`)
  en lugar de ejecutar el instalador con Wine.

> El parche vive en `node_modules`, así que se vuelve a aplicar solo cada vez
> que se ejecuta `npm run desktop:build`. Si actualizas `electron-builder` y el
> script avisa que no reconoce la versión, revisa ese archivo.

## Puertos y sesión

El servidor local usa el puerto fijo `45871` para que el `localStorage`
(token, tema, contador de llamadas) se conserve entre ejecuciones. Se puede
sobrescribir con la variable `SGVTI_DESKTOP_PORT`, pero cambiar el puerto
implica un origen distinto y obliga a iniciar sesión de nuevo.

## Impresión

`preload.js` expone `window.sgvtiDesktop.imprimir()`, que imprime el ticket en
la impresora predeterminada de Windows sin abrir el diálogo. Si la app se abre
en un navegador normal, el frontend sigue usando `window.print()`.

## Kiosco (TV)

`npm run desktop:kiosk` abre directamente `/sgvti2/turnos` en pantalla completa
y evita que la pantalla se apague. Para arrancar automáticamente, crear un
acceso directo a `SRCV.exe` con el argumento `--kiosk`.

## Firma de código

Sin certificado de firma, Windows SmartScreen mostrará una advertencia al
instalar. Para producción conviene firmar el instalador con un certificado de
code signing y configurarlo en `electron-builder`.
