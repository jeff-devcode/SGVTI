import { Injectable } from '@angular/core';
import type { Row } from 'write-excel-file/browser';
import { PgTurnoResponseDto } from '@/core/models/turno.model';

export type TurnoExportFormato = 'csv' | 'xlsx' | 'pdf';

/** Fila normalizada del reporte de turnos/solicitudes. */
export interface TurnoExportRow {
    codigo: string;
    llegada: string;
    visitante: string;
    documento: string;
    sala: string;
    motivo: string;
    prioridad: string;
    agente: string;
    llamados: number;
    estado: string;
    inicio: string;
    fin: string;
}

/** Contexto de los filtros aplicados al momento de exportar. */
export interface TurnoExportMeta {
    /** Fecha de consulta en formato explícito dd/mm/aaaa. */
    fecha: string;
    sala: string;
    estado: string;
    busqueda?: string;
    total: number;
}

/** Metadatos con la marca de descarga ya calculada. */
export interface TurnoExportMetaCompleta extends TurnoExportMeta {
    /** Fecha y hora de descarga legible: dd/mm/aaaa hh:mm:ss. */
    generadoEn: string;
    /** Fecha y hora de descarga para el nombre del archivo: aaaa-mm-dd_hh-mm-ss. */
    marcaTiempo: string;
}

interface ColumnaExport {
    key: keyof TurnoExportRow;
    label: string;
    width: number;
}

@Injectable({ providedIn: 'root' })
export class TurnosExportService {
    private readonly columnas: ColumnaExport[] = [
        { key: 'codigo', label: 'Código', width: 12 },
        { key: 'llegada', label: 'Llegada', width: 20 },
        { key: 'visitante', label: 'Visitante', width: 30 },
        { key: 'documento', label: 'Documento', width: 16 },
        { key: 'sala', label: 'Sala', width: 22 },
        { key: 'motivo', label: 'Motivo', width: 24 },
        { key: 'prioridad', label: 'Prioridad', width: 13 },
        { key: 'agente', label: 'Agente', width: 20 },
        { key: 'llamados', label: 'Llamados', width: 10 },
        { key: 'estado', label: 'Estado', width: 15 },
        { key: 'inicio', label: 'Inicio', width: 16 },
        { key: 'fin', label: 'Fin', width: 16 }
    ];

    /** Columnas reducidas para que el PDF horizontal sea legible. */
    private readonly columnasPdf: ColumnaExport[] = [
        { key: 'codigo', label: 'Código', width: 0 },
        { key: 'llegada', label: 'Llegada', width: 0 },
        { key: 'inicio', label: 'Inicio', width: 0 },
        { key: 'fin', label: 'Fin', width: 0 },
        { key: 'visitante', label: 'Visitante', width: 0 },
        { key: 'documento', label: 'Documento', width: 0 },
        { key: 'sala', label: 'Sala', width: 0 },
        { key: 'motivo', label: 'Motivo', width: 0 },
        { key: 'agente', label: 'Agente', width: 0 },
        { key: 'llamados', label: 'Llamados', width: 0 },
        { key: 'estado', label: 'Estado', width: 0 }
    ];

    buildRows(turnos: PgTurnoResponseDto[]): TurnoExportRow[] {
        return (turnos || []).map(turno => ({
            codigo: turno.scodigo || (turno.idTurno ? `#${turno.idTurno}` : ''),
            llegada: this.formatearHora12(turno.dfechaCreadoEn || turno.dfechaCreacion),
            visitante: turno.nombreVisitante || '',
            documento: turno.documentoVisitante || '',
            sala: turno.nombreSala || (turno.salaId ? `Sala #${turno.salaId}` : ''),
            motivo: turno.nombreTipoAtencion || '',
            prioridad: turno.sprioridad || '',
            agente: turno.saliasFuncionario || turno.nombreFuncionario || 'Sin asignar',
            llamados: Number(turno.cantidadLlamados ?? 0),
            estado: this.etiquetaEstado(turno.estado),
            inicio: this.formatearHora12(turno.dfechaInicioAtencionEn),
            fin: this.formatearHora12(turno.dfechaFinalizadoEn)
        }));
    }

    async exportar(
        formato: TurnoExportFormato,
        turnos: PgTurnoResponseDto[],
        meta: TurnoExportMeta
    ): Promise<void> {
        const filas = this.buildRows(turnos);
        const ahora = new Date();
        const metaCompleta: TurnoExportMetaCompleta = {
            ...meta,
            generadoEn: this.formatearFechaHora(ahora),
            marcaTiempo: this.marcaTiempo(ahora)
        };
        switch (formato) {
            case 'csv':
                this.exportCsv(filas, metaCompleta);
                return;
            case 'xlsx':
                await this.exportExcel(filas, metaCompleta);
                return;
            case 'pdf':
                await this.exportPdf(filas, metaCompleta);
                return;
        }
    }

    exportCsv(filas: TurnoExportRow[], meta: TurnoExportMetaCompleta): void {
        const separador = ';';
        const escapar = (valor: unknown): string => {
            const texto = valor === null || valor === undefined ? '' : String(valor);
            return /[";\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
        };

        const lineas = [
            this.columnas.map(columna => escapar(columna.label)).join(separador),
            ...filas.map(fila =>
                this.columnas.map(columna => escapar(fila[columna.key])).join(separador)
            )
        ];

        // BOM UTF-8 para que Excel reconozca tildes y la letra ñ.
        const contenido = '\uFEFF' + lineas.join('\r\n');
        this.descargarBlob(contenido, 'text/csv;charset=utf-8;', this.nombreArchivo(meta, 'csv'));
    }

    async exportExcel(filas: TurnoExportRow[], meta: TurnoExportMetaCompleta): Promise<void> {
        const { default: writeXlsxFile } = await import('write-excel-file/browser');

        const encabezado: Row = this.columnas.map(columna => ({
            value: columna.label,
            fontWeight: 'bold',
            backgroundColor: '#1E3A8A',
            textColor: '#FFFFFF',
            align: 'center'
        }));

        const datos: Row[] = [
            encabezado,
            ...filas.map(fila =>
                this.columnas.map(columna => fila[columna.key] as string | number)
            )
        ];

        const resumen = this.resumenPorEstado(filas);
        const hojaResumen: Row[] = [
            [{ value: 'SRCVI — Control de Solicitudes', fontWeight: 'bold', fontSize: 14 }],
            [],
            [{ value: 'Fecha consultada', fontWeight: 'bold' }, meta.fecha],
            [{ value: 'Sala', fontWeight: 'bold' }, meta.sala],
            [{ value: 'Estado', fontWeight: 'bold' }, meta.estado],
            [{ value: 'Búsqueda', fontWeight: 'bold' }, meta.busqueda || '—'],
            [{ value: 'Total de turnos', fontWeight: 'bold' }, meta.total],
            [{ value: 'Descargado el', fontWeight: 'bold' }, meta.generadoEn],
            [],
            [{ value: 'Resumen por estado', fontWeight: 'bold' }],
            [
                { value: 'Estado', fontWeight: 'bold', backgroundColor: '#E5E7EB' },
                { value: 'Cantidad', fontWeight: 'bold', backgroundColor: '#E5E7EB' }
            ],
            ...resumen.map(([estado, cantidad]) => [{ value: estado }, { value: cantidad }] as Row)
        ];

        const archivo = await writeXlsxFile(
            [
                {
                    data: datos,
                    sheet: 'Turnos',
                    columns: this.columnas.map(columna => ({ width: columna.width })),
                    stickyRowsCount: 1,
                    showGridLines: false
                },
                {
                    data: hojaResumen,
                    sheet: 'Resumen',
                    columns: [{ width: 26 }, { width: 50 }],
                    showGridLines: false
                }
            ],
            {
                fontFamily: 'Calibri',
                fontSize: 11
            }
        );

        await archivo.toFile(this.nombreArchivo(meta, 'xlsx'));
    }

    async exportPdf(filas: TurnoExportRow[], meta: TurnoExportMetaCompleta): Promise<void> {
        const { jsPDF } = await import('jspdf');
        const { autoTable } = await import('jspdf-autotable');

        const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
        const anchoPagina = doc.internal.pageSize.getWidth();
        const altoPagina = doc.internal.pageSize.getHeight();

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(15);
        doc.setTextColor(30, 58, 138);
        doc.text('SRCVI — Control de Solicitudes', 30, 34);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(70, 70, 70);
        const filtros = [
            `Fecha consultada: ${meta.fecha}`,
            `Sala: ${meta.sala}`,
            `Estado: ${meta.estado}`,
            `Total: ${meta.total}`
        ].join('    |    ');
        doc.text(filtros, 30, 50);
        if (meta.busqueda) {
            doc.text(`Búsqueda: ${meta.busqueda}`, 30, 62);
        }

        autoTable(doc, {
            head: [this.columnasPdf.map(columna => columna.label)],
            body: filas.map(fila =>
                this.columnasPdf.map(columna => String(fila[columna.key] ?? ''))
            ),
            startY: meta.busqueda ? 72 : 60,
            margin: { left: 30, right: 30, top: 58, bottom: 42 },
            styles: { font: 'helvetica', fontSize: 7, cellPadding: 2.5, overflow: 'linebreak' },
            headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: 'bold', halign: 'center' },
            alternateRowStyles: { fillColor: [243, 244, 246] },
            columnStyles: {
                1: { halign: 'center' },
                2: { halign: 'center' },
                3: { halign: 'center' },
                9: { halign: 'center' }
            }
        });

        const totalPaginas = doc.getNumberOfPages();
        for (let pagina = 1; pagina <= totalPaginas; pagina++) {
            doc.setPage(pagina);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(120, 120, 120);
            doc.text(`Descargado el ${meta.generadoEn}`, 30, altoPagina - 18);
            doc.text(`Página ${pagina} de ${totalPaginas}`, anchoPagina - 30, altoPagina - 18, {
                align: 'right'
            });
        }

        doc.save(this.nombreArchivo(meta, 'pdf'));
    }

    private resumenPorEstado(filas: TurnoExportRow[]): [string, number][] {
        const conteo = new Map<string, number>();
        for (const fila of filas) {
            conteo.set(fila.estado, (conteo.get(fila.estado) || 0) + 1);
        }
        return Array.from(conteo.entries()).sort((a, b) => a[0].localeCompare(b[0], 'es'));
    }

    private etiquetaEstado(estado?: string | null): string {
        switch ((estado || '').replace(/[\s_-]/g, '').toLowerCase()) {
            case 'enespera':
                return 'En Espera';
            case 'llamado':
                return 'Llamado';
            case 'enatencion':
                return 'En Atención';
            case 'atendido':
                return 'Atendido';
            case 'nopresentado':
                return 'No Presentado';
            case 'cancelado':
                return 'Cancelado';
            case 'transferido':
                return 'Transferido';
            default:
                return estado || '';
        }
    }

    /** Formatea solo la hora en formato 12 horas (hh:mm:ss AM/PM). */
    private formatearHora12(valor?: string): string {
        if (!valor) return '';
        const fecha = new Date(valor);
        if (Number.isNaN(fecha.getTime()) || fecha.getFullYear() <= 1) return '';
        const sufijo = fecha.getHours() >= 12 ? 'PM' : 'AM';
        let hora = fecha.getHours() % 12;
        if (hora === 0) hora = 12;
        const hh = String(hora).padStart(2, '0');
        const minuto = String(fecha.getMinutes()).padStart(2, '0');
        const segundo = String(fecha.getSeconds()).padStart(2, '0');
        return `${hh}:${minuto}:${segundo} ${sufijo}`;
    }

    private formatearFechaHora(fecha: Date): string {
        const p = this.partesCaracas(fecha);
        return `${p.dia}/${p.mes}/${p.anio} ${p.hora}:${p.minuto}:${p.segundo}`;
    }

    /**
     * Descompone un instante en la fecha/hora de pared de Caracas.
     * Se usa para las marcas de descarga, que deben reflejar la hora local
     * de Venezuela sin importar la zona horaria del dispositivo.
     */
    private partesCaracas(fecha: Date): {
        anio: string;
        mes: string;
        dia: string;
        hora: string;
        minuto: string;
        segundo: string;
    } {
        const partes = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Caracas',
            hourCycle: 'h23',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        }).formatToParts(fecha);

        const valor = (tipo: string): string =>
            partes.find(parte => parte.type === tipo)?.value || '';

        return {
            anio: valor('year'),
            mes: valor('month'),
            dia: valor('day'),
            hora: valor('hour'),
            minuto: valor('minute'),
            segundo: valor('second')
        };
    }

    private nombreArchivo(meta: TurnoExportMetaCompleta, extension: string): string {
        const limpiar = (texto: string): string =>
            (texto || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-zA-Z0-9]+/g, '_')
                .replace(/^_+|_+$/g, '');

        const fecha = limpiar(meta.fecha) || 'turnos';
        const sala = limpiar(meta.sala) || 'todas';
        const marca = meta.marcaTiempo || this.marcaTiempo(new Date());
        return `turnos_${fecha}_${sala}_${marca}.${extension}`;
    }

    /** Fecha y hora de descarga (Caracas) para el nombre del archivo: aaaa-mm-dd_hh-mm-ss. */
    private marcaTiempo(fecha: Date): string {
        const p = this.partesCaracas(fecha);
        return `${p.anio}-${p.mes}-${p.dia}_${p.hora}-${p.minuto}-${p.segundo}`;
    }

    private descargarBlob(contenido: BlobPart, mime: string, nombre: string): void {
        const blob = new Blob([contenido], { type: mime });
        const url = URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = nombre;
        document.body.appendChild(enlace);
        enlace.click();
        document.body.removeChild(enlace);
        URL.revokeObjectURL(url);
    }
}
