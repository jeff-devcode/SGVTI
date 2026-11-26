export interface CredencialesRecordadasDesktop {
    snacionalidad: string;
    ncedulaIdent: number;
    password: string;
}

export interface PuenteEscritorioSgvti {
    esEscritorio: boolean;
    imprimir: () => Promise<boolean>;
    leerAccesoRecordado: () => Promise<CredencialesRecordadasDesktop | null>;
    guardarAccesoRecordado: (credenciales: CredencialesRecordadasDesktop) => Promise<void>;
    eliminarAccesoRecordado: () => Promise<void>;
}

declare global {
    interface Window {
        sgvtiDesktop?: PuenteEscritorioSgvti;
    }
}

export {};
