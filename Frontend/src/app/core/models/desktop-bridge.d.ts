export interface CredencialesRecordadasDesktop {
    snacionalidad: string;
    ncedulaIdent: number;
    saliasFuncionario?: string;
    password: string;
}

export interface EstadoPantallaCompletaDesktop {
    pantallaCompleta: boolean;
    kiosco: boolean;
}

export interface PuenteEscritorioSgvti {
    esEscritorio: boolean;
    imprimir: () => Promise<boolean>;
    leerAccesoRecordado: () => Promise<CredencialesRecordadasDesktop | null>;
    guardarAccesoRecordado: (credenciales: CredencialesRecordadasDesktop) => Promise<void>;
    eliminarAccesoRecordado: () => Promise<void>;
    alternarPantallaCompleta: () => Promise<EstadoPantallaCompletaDesktop>;
    estadoPantallaCompleta: () => Promise<EstadoPantallaCompletaDesktop>;
    alCambiarPantallaCompleta: (
        callback: (estado: EstadoPantallaCompletaDesktop) => void
    ) => () => void;
}

declare global {
    interface Window {
        sgvtiDesktop?: PuenteEscritorioSgvti;
    }
}

export {};
