import { AbstractControl } from '@angular/forms';
import { InputValidationResponse } from './InputValidationResponse.interface';


export function rfcValidator(
  formControl: AbstractControl
): InputValidationResponse {
  // El campo vacío lo valida makeRequired.
  if (!formControl.value) return null;

  const RFC_REGEX = new RegExp(
    /^([A-Z,Ñ,&]{3,4}([0-9]{2})(0[1-9]|1[0-2])(0[1-9]|1[0-9]|2[0-9]|3[0-1])[A-Z|\d]{3})$/
  );

  if (RFC_REGEX.test(formControl.value)) {
    return null;
  }

  return {
    message: 'Formato incorrecto****',
  };
}
