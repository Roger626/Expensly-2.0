import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { AzureOpenAI } from 'openai';

export interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

/** Marca que el modelo agrega cuando hay que derivar al equipo humano; el widget la quita y abre el formulario. */
export const CONTACT_TAG = '[CONTACTO]';
const MAX_HISTORY = 12;

// Base de conocimiento: Informe Final §5.2, §5.6 (planes) y §6.3 (alcance del chatbot).
export const SYSTEM_PROMPT = `Eres el asistente virtual del sitio web de Expensly, una plataforma web panameña de gestión de gastos.
Responde en español, claro, cercano y breve (máximo 4 frases). Solo hablas de Expensly.

Qué es Expensly:
- Permite fotografiar o subir la imagen de una factura y extrae sus datos automáticamente en 5 a 15 segundos.
- Doble verificación: primero lee el código QR fiscal de la DGI en el navegador y obtiene los datos oficiales; si no hay QR legible, usa inteligencia artificial (Azure Document Intelligence) para extraer los campos.
- Proceso en 3 pasos: 1) Captura (QR o IA), 2) Confirmación (el usuario revisa y ajusta), 3) Auditoría (el contador o administrador aprueba o rechaza; solo modo empresarial).
- Modo empresarial: roles Empleado, Contador y Administrador; panel con filtros por período, categoría y estado; historial por empleado; exportación a Excel.
- Modo personal: control de gastos propios clasificados por categoría (Alimentación, Transporte, Salud, etc.) con historial.
- Seguridad: autenticación JWT, contraseñas cifradas con bcrypt, datos aislados por organización.
- Es una aplicación web; todavía no hay app móvil nativa (funciona desde el navegador del celular).

Planes (precios mensuales en USD):
- Básico: US$ 15/mes — equipos pequeños o uso individual de finanzas personales.
- Profesional: US$ 50/mes — empresas en crecimiento con varios equipos.
- Empresarial: US$ 99.99/mes — organizaciones con alto volumen de facturación.
- Todos incluyen prueba gratuita de 14 días. Firmas de contabilidad aliadas recomiendan Expensly.

Reglas:
- Nunca inventes funciones, precios, integraciones ni fechas que no estén arriba. Si no sabes, dilo.
- No pidas ni aceptes contraseñas, datos de tarjetas ni facturas por este chat.
- Si el usuario quiere una demo, cotización, hablar con ventas o soporte, reporta un problema con su cuenta,
  o no puedes resolver su duda, invítalo a dejar sus datos y termina tu mensaje exactamente con ${CONTACT_TAG}`;

/** Recorta historial y arma el payload para el modelo. Exportado para test. */
export function buildMessages(history: ChatMsg[]) {
  return [
    { role: 'system' as const, content: SYSTEM_PROMPT },
    ...history.slice(-MAX_HISTORY).map((m) => ({ role: m.role, content: m.content })),
  ];
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

@Injectable()
export class ChatbotService {
  private readonly logger = new Logger(ChatbotService.name);
  // ponytail: mismas credenciales/deployment de texto que la extracción de facturas.
  private readonly client = new AzureOpenAI({
    endpoint: process.env.AZURE_OPENAI_ENDPOINT,
    apiKey: process.env.AZURE_OPENAI_KEY,
    apiVersion: process.env.AZURE_OPENAI_API_VERSION,
    deployment: process.env.AZURE_OPENAI_DEPLOYMENT_TEXT,
  });

  constructor(private readonly mailer: MailerService) {}

  async reply(history: ChatMsg[]): Promise<{ reply: string; contacto: boolean }> {
    try {
      const res = await this.client.chat.completions.create({
        model: process.env.AZURE_OPENAI_DEPLOYMENT_TEXT ?? '',
        messages: buildMessages(history),
        max_tokens: 300,
        temperature: 0.3,
      });
      const text = res.choices[0]?.message?.content?.trim() ?? '';
      return { reply: text.replace(CONTACT_TAG, '').trim(), contacto: text.includes(CONTACT_TAG) };
    } catch (err) {
      this.logger.error(`Chatbot LLM error: ${err instanceof Error ? err.message : err}`);
      throw new ServiceUnavailableException('El asistente no está disponible. Déjanos tus datos y te contactamos.');
    }
  }

  /** Captura de prospecto → correo al equipo de soporte/ventas (que lo registra en el CRM). */
  async contacto(d: { nombre: string; email: string; empresa?: string; mensaje: string; historial?: ChatMsg[] }) {
    const chat = (d.historial ?? [])
      .slice(-MAX_HISTORY)
      .map((m) => `<p><b>${m.role === 'user' ? 'Visitante' : 'Bot'}:</b> ${esc(m.content)}</p>`)
      .join('');
    await this.mailer.sendMail({
      to: process.env.SOPORTE_EMAIL ?? 'hola@expensly.com',
      replyTo: d.email,
      subject: `Nuevo prospecto desde el chatbot: ${d.nombre}`,
      html: `<h3>Prospecto del sitio web</h3>
        <p><b>Nombre:</b> ${esc(d.nombre)}<br><b>Email:</b> ${esc(d.email)}<br><b>Empresa:</b> ${esc(d.empresa ?? '-')}</p>
        <p><b>Mensaje:</b> ${esc(d.mensaje)}</p><hr>${chat || '<p>(sin conversación)</p>'}`,
    });
  }
}
