import { AbstractControl } from '@angular/forms';
import { InputValidationResponse } from './InputValidationResponse.interface';


export function UpperAlphanumericValidator(
  { value }: AbstractControl
): InputValidationResponse {
  // El campo vacío lo valida makeRequired.
  if (!value) return null;

  const UPPERCASE_ALPHANUMERIC_REGEX = new RegExp(/^[A-Z0-9]+$/);

  if (UPPERCASE_ALPHANUMERIC_REGEX.test(value)) {
    return null;
  }

  return {
    message: 'Formato incorrecto****',
  };
}
