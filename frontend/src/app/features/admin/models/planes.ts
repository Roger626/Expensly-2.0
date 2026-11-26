// Catálogo de planes. Fuente de verdad del precio: PLAN_PRICES en
// backend/src/modules/suscripciones/controllers/suscripciones.controller.ts
export type PlanKey = 'basic' | 'pro' | 'premium';

export interface Plan {
  key: PlanKey;
  nombre: string;
  precio: number;          // USD al mes
  para: string;
}

export const PLANES: Plan[] = [
  { key: 'basic', nombre: 'Básico', precio: 15, para: 'Equipos pequeños o uso individual de finanzas personales.' },
  { key: 'pro', nombre: 'Profesional', precio: 50, para: 'Empresas en crecimiento con varios equipos.' },
  { key: 'premium', nombre: 'Empresarial', precio: 99.99, para: 'Organizaciones con alto volumen de facturación.' },
];

export const planDe = (key: string | null | undefined): Plan => PLANES.find((p) => p.key === key) ?? PLANES[1];

export const ESTADO_SUSCRIPCION: Record<string, { label: string; tone: string }> = {
  Trial: { label: 'En prueba', tone: 'brand' },
  Activa: { label: 'Activa', tone: 'ok' },
  PendientePago: { label: 'Pago pendiente', tone: 'warn' },
  Suspendida: { label: 'Suspendida', tone: 'danger' },
  Cancelada: { label: 'Cancelada', tone: 'plain' },
};
