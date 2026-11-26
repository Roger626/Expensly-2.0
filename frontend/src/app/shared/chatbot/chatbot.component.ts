import { Component, ElementRef, HostListener, ViewChild, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../environments/environment';

interface Msg { role: 'user' | 'assistant'; content: string; }

// ponytail: número placeholder; reemplazar por el de WhatsApp Business real (Informe §6.1).
export const WHATSAPP_NUMERO = '50700000000';
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent('Hola, quiero información sobre Expensly')}`;

/**
 * Chatbot del sitio web (Informe Final §6.3): responde preguntas frecuentes sobre planes,
 * funcionamiento y prueba gratuita, captura datos de contacto y deriva al equipo.
 */
@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './chatbot.component.html',
  styleUrl: './chatbot.component.css',
})
export class ChatbotComponent {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/chatbot`;

  @ViewChild('log') log?: ElementRef<HTMLElement>;
  @ViewChild('fab') fab?: ElementRef<HTMLButtonElement>;

  readonly whatsapp = WHATSAPP_URL;
  readonly sugerencias = ['¿Cuánto cuesta?', '¿Cómo funciona?', '¿Hay prueba gratis?', 'Quiero una demo'];
  open = signal(false);
  busy = signal(false);
  showLead = signal(false);
  leadSent = signal(false);
  messages = signal<Msg[]>([
    { role: 'assistant', content: '¡Hola! Soy el asistente de Expensly. Pregúntame por planes, cómo funciona o la prueba gratuita.' },
  ]);
  draft = '';
  lead = { nombre: '', email: '', empresa: '', mensaje: '' };
  leadError = '';

  toggle(v = !this.open()) {
    this.open.set(v);
    if (!v) this.fab?.nativeElement.focus();
  }

  @HostListener('document:keydown.escape')
  onEsc() { if (this.open()) this.toggle(false); }

  send(text = this.draft.trim()) {
    if (!text || this.busy()) return;
    this.draft = '';
    this.push({ role: 'user', content: text });
    this.busy.set(true);
    // El saludo inicial es local: no se manda al modelo.
    const history = this.messages().slice(1).slice(-12);
    this.http.post<{ reply: string; contacto: boolean }>(this.api, { messages: history }).subscribe({
      next: (r) => {
        this.push({ role: 'assistant', content: r.reply });
        if (r.contacto) this.showLead.set(true);
        this.busy.set(false);
      },
      error: (e) => {
        this.push({
          role: 'assistant',
          content: e?.status === 429
            ? 'Vas muy rápido 🙂 Espera un momento e intenta de nuevo.'
            : 'No pude responder ahora. Déjanos tus datos y el equipo te contacta.',
        });
        if (e?.status !== 429) this.showLead.set(true);
        this.busy.set(false);
      },
    });
  }

  sendLead() {
    const { nombre, email, empresa, mensaje } = this.lead;
    if (nombre.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || mensaje.trim().length < 2) {
      this.leadError = 'Completa nombre, un correo válido y tu mensaje.';
      return;
    }
    this.leadError = '';
    this.busy.set(true);
    const body = {
      nombre: nombre.trim(), email: email.trim(), mensaje: mensaje.trim(),
      ...(empresa.trim() ? { empresa: empresa.trim() } : {}),
      historial: this.messages().slice(1).slice(-12),
    };
    this.http.post(`${this.api}/contacto`, body).subscribe({
      next: () => {
        this.showLead.set(false);
        this.leadSent.set(true);
        this.push({ role: 'assistant', content: `¡Gracias, ${body.nombre}! El equipo te escribirá a ${body.email} en menos de 2 horas hábiles.` });
        this.busy.set(false);
      },
      error: () => {
        this.leadError = 'No se pudo enviar. Escríbenos por WhatsApp o a hola@expensly.com.';
        this.busy.set(false);
      },
    });
  }

  private push(m: Msg) {
    this.messages.update((list) => [...list, m]);
    setTimeout(() => this.log?.nativeElement.scrollTo({ top: 1e6 }));
  }
}
