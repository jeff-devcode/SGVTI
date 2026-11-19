#!/usr/bin/env node
'use strict';

/**
 * Permite generar el instalador NSIS de Windows en Linux sin Wine.
 *
 * electron-builder compila primero un instalador "semilla" que escribe el
 * desinstalador y después ejecuta ese .exe con Wine para extraerlo. En Linux
 * no hay Wine (y el toolset empaquetado de electron-builder no incluye las
 * DLLs PE necesarias), pero electron-builder ya trae `UninstallerReader`, un
 * lector NSIS en JavaScript puro que reconstruye ese desinstalador.
 *
 * Este parche activa `UninstallerReader` también en Linux. Es idempotente y
 * solo toca `node_modules`, por lo que debe ejecutarse después de cada
 * `npm install` (los scripts `desktop:build` ya lo invocan).
 *
 * Si electron-builder cambia esta parte del código, el script falla con un
 * mensaje claro en lugar de generar un instalador inválido en silencio.
 */

const fs = require('node:fs');
const path = require('node:path');

const RUTA = path.join(
    __dirname,
    '..',
    'node_modules',
    'app-builder-lib',
    'out',
    'targets',
    'nsis',
    'NsisTarget.js'
);

const ORIGINAL = 'if ((0, macosVersion_1.isMacOsCatalina)()) {';
const PARCHEADO = 'if ((0, macosVersion_1.isMacOsCatalina)() || process.platform === "linux") {';

function main() {
    if (!fs.existsSync(RUTA)) {
        console.error(`[nsis-linux] No se encontró ${RUTA}. Ejecuta "npm install" en Frontend2.`);
        process.exit(1);
    }

    const codigo = fs.readFileSync(RUTA, 'utf8');

    if (codigo.includes(PARCHEADO)) {
        console.log('[nsis-linux] electron-builder ya está preparado para generar NSIS en Linux.');
        return;
    }

    if (!codigo.includes(ORIGINAL)) {
        console.error(
            '[nsis-linux] No se reconoce la versión de electron-builder instalada.\n' +
                `Esperaba encontrar:\n  ${ORIGINAL}\n` +
                'Actualiza scripts/patch-electron-builder-nsis.js o genera el instalador en Windows.'
        );
        process.exit(1);
    }

    fs.writeFileSync(RUTA, codigo.replace(ORIGINAL, PARCHEADO), 'utf8');
    console.log('[nsis-linux] Parche aplicado: UninstallerReader habilitado en Linux (sin Wine).');
}

main();
