import { esAgenteAtencion, normalizarRolId } from './auth.service';

describe('normalizarRolId', () => {
    it('normaliza un ID de rol serializado como texto', () => {
        expect(normalizarRolId('3')).toBe(3);
    });

    it('rechaza valores vacíos o que no representen un ID válido', () => {
        expect(normalizarRolId(null)).toBeNull();
        expect(normalizarRolId('')).toBeNull();
        expect(normalizarRolId('rol')).toBeNull();
    });
});

describe('esAgenteAtencion', () => {
    it('exime el rol 3 tanto si llega como número como si llega como texto', () => {
        expect(esAgenteAtencion(3)).toBeTrue();
        expect(esAgenteAtencion('3')).toBeTrue();
    });

    it('no exime a otros roles', () => {
        expect(esAgenteAtencion(2)).toBeFalse();
        expect(esAgenteAtencion('4')).toBeFalse();
    });
});
