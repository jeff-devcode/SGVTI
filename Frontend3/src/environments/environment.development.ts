/**
 * Entorno de desarrollo.
 *
 * La ruta relativa `/sgvti/api` es interceptada por `proxy.conf.json`
 * (ver `ng serve`), evitando CORS y el uso de IPs internas en el código.
 */
export const environment = {
    production: false,
    apiUrl: '/sgvti/api'
};
