import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

const KEY = 'expensly-csat-at';
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // ponytail: 1 encuesta por semana por navegador

/** Encuesta breve tras procesar una factura (Informe §9.1 CSAT, meta ≥ 85 % de notas 4-5). */
@Component({
  selector: 'app-csat',
  standalone: true,
  template: `
    @if (visible()) {
      <div class="csat" role="group" aria-labelledby="csat-q">
        @if (!sent()) {
          <p id="csat-q">¿Qué tan satisfecho estás con la lectura de esta factura?</p>
          <div class="opts">
            @for (n of [1, 2, 3, 4, 5]; track n) {
              <button type="button" (click)="rate(n)" [attr.aria-label]="n + ' de 5'">{{ n }}</button>
            }
          </div>
          <div class="scale" aria-hidden="true"><span>Nada</span><span>Mucho</span></div>
        } @else {
          <p>¡Gracias por tu opinión!</p>
        }
      </div>
    }
  `,
  styles: [`
    .csat { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--line, #DADCE0); display: grid; gap: 8px; justify-items: center; }
    p { margin: 0; font-size: 14px; color: var(--muted, #5F6368); }
    .opts { display: flex; gap: 6px; }
    button { width: 40px; height: 40px; border-radius: 8px; border: 1px solid var(--line, #DADCE0); background: #fff;
      font: inherit; font-weight: 600; cursor: pointer; color: var(--ink, #202124); }
    button:hover, button:focus-visible { border-color: var(--blue, #1A73E8); color: var(--blue, #1A73E8); }
    .scale { display: flex; justify-content: space-between; width: 232px; font-size: 11.5px; color: var(--muted, #5F6368); }
  `],
})
export class CsatComponent {
  private http = inject(HttpClient);
  sent = signal(false);
  visible = signal(this.due());

  rate(puntaje: number) {
    this.sent.set(true);
    try { localStorage.setItem(KEY, String(Date.now())); } catch { /* sin storage: puede volver a preguntar */ }
    this.http.post(`${environment.apiUrl}/auditoria/csat`, { puntaje }).subscribe({ error: () => {} });
  }

  private due(): boolean {
    try { return Date.now() - Number(localStorage.getItem(KEY) ?? 0) > COOLDOWN_MS; } catch { return true; }
  }
}
