import { AbstractControl } from '@angular/forms';
import { InputValidationResponse } from './InputValidationResponse.interface';


// Clave de producto o servicio del SAT: 8 dígitos.
export function claveSatValidator({ value }: AbstractControl): InputValidationResponse {
  // El campo vacío lo valida makeRequired.
  if (!value) return null;

  if (/^[0-9]{8}$/.test(value)) {
    return null;
  }

  return {
    message: 'La clave SAT debe tener 8 dígitos',
  };
}
