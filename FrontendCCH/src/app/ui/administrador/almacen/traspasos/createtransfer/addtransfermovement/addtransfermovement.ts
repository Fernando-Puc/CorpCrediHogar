
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NgSelectModule } from '@ng-select/ng-select';
import { forkJoin } from 'rxjs';

import { TextInputComponent } from '../../../../../generic components/input/input.component.';
import { ActionButtonComponent } from '../../../../../generic components/actionButton/actionButton.component';

import { makeRequired } from '../../../../../../core/validators/makeRequired.validator';
import { getproductsDto } from '../../../../../../core/models/products';
import { TransferMovementView } from '../../../../../../core/models/transfers';
import { ExistenciaDto } from '../../../../../../core/models/existences';
import { ExistencesService } from '../../../../../../core/services/existence.service';
import { numberValidator } from '../../../../../../core/validators/numberValidator';

export interface TransferMovementDialogData {
  products: getproductsDto[];
  movement?: TransferMovementView;
  IDAlmacenOrigen: number;
  NombreAlmacenOrigen: string;
  IDAlmacenDestino: number;
  NombreAlmacenDestino: string;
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
export class Addtransfermovement implements OnInit {

  formGroup: FormGroup;

  products: getproductsDto[];
  existences: ExistenciaDto[] | null = null;
  destinationExistences: ExistenciaDto[] | null = null;

  isEdit: boolean;
  errorMessage: string = '';

  constructor(
    private dialogRef: MatDialogRef<Addtransfermovement, TransferMovementView>,
    @Inject(MAT_DIALOG_DATA) public data: TransferMovementDialogData,
    private existencesService: ExistencesService,
    private changeDetectorRef: ChangeDetectorRef,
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
        [makeRequired, numberValidator]
      ),
    });
  }

  ngOnInit(): void {
    forkJoin({
      origen: this.existencesService.getWarehouseExistences(this.data.IDAlmacenOrigen),
      destino: this.existencesService.getWarehouseExistences(this.data.IDAlmacenDestino),
    }).subscribe({
      next: ({ origen, destino }) => {
        this.existences = origen.data;
        this.destinationExistences = destino.data;
        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        this.errorMessage = 'No se pudieron cargar las existencias de los almacenes';
        this.changeDetectorRef.markForCheck();
      },
    });
  }

  // Si el producto no está en el almacén, su existencia es 0.
  private buscarExistencia(existences: ExistenciaDto[] | null): number | null {
    const IDProducto = Number(this.formGroup.value.producto);
    if (!existences || !IDProducto) return null;

    const existencia = existences.find(e => Number(e.IDProducto) === IDProducto);

    return Number(existencia?.Existencia ?? 0);
  }

  get existenciaActual(): number | null {
    return this.buscarExistencia(this.existences);
  }

  get existenciaDestino(): number | null {
    return this.buscarExistencia(this.destinationExistences);
  }

  get cantidadCapturada(): number {
    return Number(this.formGroup.value.cantidad) || 0;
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

    if (this.existenciaActual !== null && cantidad > this.existenciaActual) {
      this.errorMessage = `Solo hay ${this.existenciaActual} en existencia`;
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
