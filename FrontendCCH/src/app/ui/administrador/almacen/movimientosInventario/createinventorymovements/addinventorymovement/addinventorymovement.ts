import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { TextInputComponent } from '../../../../../generic components/input/input.component.';
import { ActionButtonComponent } from '../../../../../generic components/actionButton/actionButton.component';
import { SafeHtmlPipe } from '../../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { Empresas, getWarehouseDto, getWarehousesDto } from '../../../../../../core/models/catalogs';
import { getproductsDto } from '../../../../../../core/models/products';
import { InventoryMovementView } from '../../../../../../core/models/inventorymovements';
import { ExistenciaDto } from '../../../../../../core/models/existences';
import { ExistencesService } from '../../../../../../core/services/existence.service';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Addtransfermovement } from '../../../traspasos/createtransfer/addtransfermovement/addtransfermovement';
import { makeRequired } from '../../../../../../core/validators/makeRequired.validator';
import { numberValidator } from '../../../../../../core/validators/numberValidator';

export interface InventoryMovementDialogData{
  products: getproductsDto[];
  movement?: InventoryMovementView;
  IDAlmacen: number;
  NombreAlmacen: string;
  tipoMovimiento: 'Entrada' | 'Salida';
}


@Component({
  selector: 'app-addinventorymovement',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgSelectModule, TextInputComponent, ActionButtonComponent],
  templateUrl: './addinventorymovement.html',
  styleUrl: './addinventorymovement.scss',
})
export class Addinventorymovement implements OnInit {

  formgroup: FormGroup;
  products: getproductsDto[];
  existences: ExistenciaDto[] | null = null;
  isEdit: boolean;
  errorMessage: string = '';

  constructor(private dialogRef: MatDialogRef<Addinventorymovement, InventoryMovementView >,
    @Inject(MAT_DIALOG_DATA) public data: InventoryMovementDialogData,
    private existencesService: ExistencesService,
    private changeDetectorRef: ChangeDetectorRef,
  ){
    this.products = data.products;
    this.isEdit = !!data.movement;

    const movement = data.movement;
    this.formgroup = new FormGroup({
      producto: new FormControl(
        movement?.IDProducto ?? '', [makeRequired]),

      cantidad: new FormControl(movement ? String(movement.Cantidad): '' ,[makeRequired, numberValidator]),
    });
  }

  ngOnInit(): void {
    this.existencesService.getWarehouseExistences(this.data.IDAlmacen).subscribe({
      next: (response) => {
        this.existences = response.data;
        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        this.errorMessage = 'No se pudieron cargar las existencias del almacén';
        this.changeDetectorRef.markForCheck();
      },
    });
  }

  get esSalida(): boolean {
    return this.data.tipoMovimiento === 'Salida';
  }

  // Si el producto no está en el almacén, su existencia es 0.
  get existenciaActual(): number | null {
    const IDProducto = Number(this.formgroup.value.producto);
    if (!this.existences || !IDProducto) return null;

    const existencia = this.existences.find(e => Number(e.IDProducto) === IDProducto);

    return Number(existencia?.Existencia ?? 0);
  }

  get cantidadCapturada(): number {
    return Number(this.formgroup.value.cantidad) || 0;
  }

  // La salida resta existencias y la entrada las suma.
  get existenciaFinal(): number {
    const actual = this.existenciaActual ?? 0;
    return this.esSalida ? actual - this.cantidadCapturada : actual + this.cantidadCapturada;
  }

  searchProduct = (term: string, item: getproductsDto): boolean => {
    return `${item.codigo} ${item.nombre}`.toLowerCase().includes(term.trim().toLowerCase());
  };

  onSave(): void {
    this.errorMessage = '';
    if (this.formgroup.invalid){
      this.formgroup.markAllAsTouched();
      return;
    }

    const value = this.formgroup.value;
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

    if (this.esSalida && this.existenciaActual !== null && cantidad > this.existenciaActual) {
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

