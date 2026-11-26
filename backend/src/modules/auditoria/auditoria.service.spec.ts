import { calcularKpis } from './auditoria.service';

describe('calcularKpis', () => {
  it('promedia tiempos y calcula CSAT como % de notas 4-5', () => {
    const k = calcularKpis([
      { accion: 'FACTURA_PROCESADA', detalle: { ms: 4000 } },
      { accion: 'FACTURA_PROCESADA', detalle: { ms: 8000 } },
      { accion: 'CSAT', detalle: { puntaje: 5 } },
      { accion: 'CSAT', detalle: { puntaje: 4 } },
      { accion: 'CSAT', detalle: { puntaje: 2 } },
      { accion: 'CSAT', detalle: { puntaje: 5 } },
    ]);
    expect(k).toEqual({ facturasProcesadas: 2, tiempoPromedioSeg: 6, respuestasCsat: 4, csatPct: 75 });
  });

  it('sin datos devuelve null', () => {
    expect(calcularKpis([])).toEqual({ facturasProcesadas: 0, tiempoPromedioSeg: null, respuestasCsat: 0, csatPct: null });
  });
});
