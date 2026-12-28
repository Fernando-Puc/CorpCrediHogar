import { AbstractControl } from '@angular/forms';
import { InputValidationResponse } from './InputValidationResponse.interface';


// Números con máximo 2 decimales.
export function decimalValidator({ value }: AbstractControl): InputValidationResponse {
  // El campo vacío lo valida makeRequired.
  if (!value) return null;

  if (/^\d{1,12}(\.\d{1,2})?$/.test(value)) {
    return null;
  }

  return {
    message: 'Solo números, con máximo 2 decimales',
  };
}
