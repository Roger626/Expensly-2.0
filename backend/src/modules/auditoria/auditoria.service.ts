import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Registro de acciones (Informe §5.6 "registro de acciones relevantes") sobre
 * la tabla logs_auditoria. También guarda las mediciones de los KPIs que el
 * informe toma "de los registros de la plataforma" (§9.1):
 *   - FACTURA_PROCESADA → tiempo de procesamiento por comprobante (meta ≤ 15 s)
 *   - CSAT              → encuesta breve tras procesar facturas (meta ≥ 85 %)
 */
@Injectable()
export class AuditoriaService {
  private readonly logger = new Logger(AuditoriaService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Nunca lanza: un fallo de auditoría no debe romper la operación principal. */
  async registrar(organizacionId: string, usuarioId: string | null, accion: string, detalle?: Record<string, unknown>) {
    try {
      await this.prisma.logs_auditoria.create({
        data: { organizacion_id: organizacionId, usuario_id: usuarioId, accion, detalle: detalle as never },
      });
    } catch (err) {
      this.logger.error(`No se pudo registrar ${accion}: ${err instanceof Error ? err.message : err}`);
    }
  }

  /** Historial de una factura: quién hizo qué y cuándo. */
  historialFactura(facturaId: string, organizacionId: string) {
    return this.prisma.logs_auditoria.findMany({
      where: { organizacion_id: organizacionId, detalle: { path: ['facturaId'], equals: facturaId } },
      orderBy: { fecha: 'asc' },
      select: { accion: true, detalle: true, fecha: true, usuarios: { select: { nombre_completo: true } } },
    });
  }

  /** KPIs del último `dias` días para la organización. */
  async kpis(organizacionId: string, dias = 30) {
    const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
    const rows = await this.prisma.logs_auditoria.findMany({
      where: { organizacion_id: organizacionId, accion: { in: ['FACTURA_PROCESADA', 'CSAT'] }, fecha: { gte: desde } },
      select: { accion: true, detalle: true },
    });
    return calcularKpis(rows.map((r) => ({ accion: r.accion, detalle: (r.detalle ?? {}) as Record<string, number> })));
  }
}

/** Puro para poder testearlo sin DB. */
export function calcularKpis(rows: { accion: string; detalle: Record<string, number> }[]) {
  const tiempos = rows.filter((r) => r.accion === 'FACTURA_PROCESADA').map((r) => r.detalle.ms).filter(Number.isFinite);
  const notas = rows.filter((r) => r.accion === 'CSAT').map((r) => r.detalle.puntaje).filter(Number.isFinite);
  const prom = tiempos.length ? tiempos.reduce((a, b) => a + b, 0) / tiempos.length : null;
  return {
    facturasProcesadas: tiempos.length,
    tiempoPromedioSeg: prom === null ? null : Math.round(prom / 100) / 10,
    respuestasCsat: notas.length,
    // CSAT = respuestas de 4 o 5 ÷ total × 100 (Informe §9.1)
    csatPct: notas.length ? Math.round((notas.filter((n) => n >= 4).length / notas.length) * 100) : null,
  };
}
