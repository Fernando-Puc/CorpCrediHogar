import { AbstractControl, ValidationErrors } from '@angular/forms';

export function numberValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;

  // El campo vacío lo valida makeRequired.
  if (!value) return null;

  const isValid = /^[0-9]{1,15}$/.test(value);

  if (isValid) {
    return null;
  }

  return {
      message: 'Formato inválido, solo se aceptan numeros.',
  };
}
