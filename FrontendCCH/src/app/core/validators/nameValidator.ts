import { AbstractControl } from '@angular/forms';
import { InputValidationResponse } from './InputValidationResponse.interface';


export function nameValidator(  { value }: AbstractControl
): InputValidationResponse {
  // El campo vacío lo valida makeRequired.
  if (!value) return null;

  const VALID_NAME_REGEX = new RegExp(/^(?:\p{Lu}[\p{L}'-]*\s?)+$/u);

  if (VALID_NAME_REGEX.test(value)) {
    return null;
  }

  return {
    message: 'Formato incorrecto****',
  };
}
