/**
 * Entorno de producción.
 *
 * Se usa una URL relativa para que el frontend consuma la API desde el mismo
 * origen (HTTPS) y no dependa de una IP interna embebida en el bundle.
 * Si el backend vive en otro dominio, reemplazar por la URL HTTPS pública
 * correspondiente al momento del despliegue.
 */
export const environment = {
    production: true,
    apiUrl: '/sgvti/api'
};
