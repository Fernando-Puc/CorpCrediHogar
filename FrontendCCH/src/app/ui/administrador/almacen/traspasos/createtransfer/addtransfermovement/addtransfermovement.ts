
import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NgSelectModule } from '@ng-select/ng-select';

import { TextInputComponent } from '../../../../../generic components/input/input.component.';
import { ActionButtonComponent } from '../../../../../generic components/actionButton/actionButton.component';

import { makeRequired } from '../../../../../../core/validators/makeRequired.validator';
import { getproductsDto } from '../../../../../../core/models/products';
import { TransferMovementView } from '../../../../../../core/models/transfers';

export interface TransferMovementDialogData {
  products: getproductsDto[];
  movement?: TransferMovementView;
}

@Component({
  selector: 'app-addtransfermovement',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NgSelectModule,
    TextInputComponent,
    ActionButtonComponent,
  ],
  templateUrl: './addtransfermovement.html',
  styleUrl: './addtransfermovement.scss',
})
export class Addtransfermovement {

  formGroup: FormGroup;

  products: getproductsDto[];

  isEdit: boolean;
  errorMessage: string = '';

  constructor(
    private dialogRef: MatDialogRef<Addtransfermovement, TransferMovementView>,
    @Inject(MAT_DIALOG_DATA) public data: TransferMovementDialogData,
  ) {

    this.products = data.products;
    this.isEdit = !!data.movement;

    const movement = data.movement;

    this.formGroup = new FormGroup({
      producto: new FormControl(
        movement?.IDProducto ?? '',
        [makeRequired]
      ),

      cantidad: new FormControl(
        movement ? String(movement.Cantidad) : '',
        [makeRequired]
      ),
    });
  }

  searchProduct = (term: string, item: getproductsDto): boolean => {
    return `${item.codigo} ${item.nombre}`
      .toLowerCase()
      .includes(term.trim().toLowerCase());
  };

  onSave(): void {

    this.errorMessage = '';

    if (this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      return;
    }

    const value = this.formGroup.value;

    const IDProducto = Number(value.producto);
    const cantidad = Number(value.cantidad);

    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      this.errorMessage = 'La cantidad debe ser mayor a 0';
      return;
    }

    if (!Number.isFinite(IDProducto) || IDProducto <= 0) {
      this.errorMessage = 'Selecciona un producto válido';
      return;
    }

    const producto = this.products.find(
      product => product.IDProducto === IDProducto
    );

    if (!producto) {
      this.errorMessage = 'No se encontró el producto seleccionado';
      return;
    }

    this.dialogRef.close({
      IDProducto,
      CodigoProducto: producto.codigo,
      NombreProducto: producto.nombre,
      UnidadMedidaProducto: producto.unidadMedida?.nombre ?? '',
      Cantidad: cantidad,
    });
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}
 