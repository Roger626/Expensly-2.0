import { Component, Output, EventEmitter, OnInit, inject } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, FormBuilder, Validators} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { InputComponent } from '../../../../shared/input/input/input.component';

@Component({
  selector: 'app-onboarding-paso1',
  standalone: true,
  imports: [InputComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './onboarding-paso1.component.html',
  styleUrl: './onboarding-paso1.component.css'
})
export class OnboardingPaso1Component implements OnInit {
  private route = inject(ActivatedRoute);
  onboardingForm: FormGroup;

  @Output() nextStep = new EventEmitter<any>();
  
  constructor(
    private formBuilder: FormBuilder
  ) { 
    this.onboardingForm = this.formBuilder.group({
      tipo: new FormControl<'EMPRESA' | 'PERSONAL'>('EMPRESA', { nonNullable: true }),
      companyNombre: new FormControl("", [Validators.required, Validators.minLength(3)]),
      ruc: new FormControl("", [Validators.required, Validators.pattern(/^\d{11}$/)]),
      dv: new FormControl("", [Validators.required, Validators.pattern(/^\d{1,2}$/)])
    });
    this.onboardingForm.controls['tipo'].valueChanges.subscribe((t) => this.applyTipo(t));
  }

  // En ngOnInit (no en el constructor): el padre llama setFormData() antes y pisaría el valor.
  ngOnInit() {
    // Landing "Crear cuenta personal" → ?tipo=personal
    if (this.route.snapshot.queryParamMap.get('tipo') === 'personal') {
      this.onboardingForm.controls['tipo'].setValue('PERSONAL');
    }
  }

  get personal(): boolean {
    return this.onboardingForm.controls['tipo'].value === 'PERSONAL';
  }

  /** En modo personal no hay empresa: se deshabilitan (y no validan) los campos de RUC. */
  private applyTipo(tipo: string) {
    for (const k of ['companyNombre', 'ruc', 'dv']) {
      const c = this.onboardingForm.controls[k];
      tipo === 'PERSONAL' ? c.disable({ emitEvent: false }) : c.enable({ emitEvent: false });
    }
  }

  setFormData(data: any) {
    if (data) {
      this.onboardingForm.patchValue(data);
    }
  }

  onNext() {
    if (this.onboardingForm.valid) {
      this.nextStep.emit(this.onboardingForm.getRawValue());
    } else {
      this.onboardingForm.markAllAsTouched();
    }
  }
}
