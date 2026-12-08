import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { TextInputComponent } from '../../../../../generic components/input/input.component.';
import { ActionButtonComponent } from '../../../../../generic components/actionButton/actionButton.component';
import { SafeHtmlPipe } from '../../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { Empresas, getWarehouseDto, getWarehousesDto } from '../../../../../../core/models/catalogs';
import { getproductsDto } from '../../../../../../core/models/products';
import { InventoryMovementView } from '../../../../../../core/models/inventorymovements';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Addtransfermovement } from '../../../traspasos/createtransfer/addtransfermovement/addtransfermovement';
import { makeRequired } from '../../../../../../core/validators/makeRequired.validator';

export interface InventoryMovementDialogData{
  products: getproductsDto[];
  movement?: InventoryMovementView;
}


@Component({
  selector: 'app-addinventorymovement',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgSelectModule, TextInputComponent, ActionButtonComponent],
  templateUrl: './addinventorymovement.html',
  styleUrl: './addinventorymovement.scss',
})
export class Addinventorymovement{

  formgroup: FormGroup;
  products: getproductsDto[];
  isEdit: boolean;
  errorMessage: string = '';

  constructor(private dialogRef: MatDialogRef<Addinventorymovement, InventoryMovementView >, 
    @Inject(MAT_DIALOG_DATA) public data: InventoryMovementDialogData,
  ){
    this.products = data.products;
    this.isEdit = !!data.movement;

    const movement = data.movement;
    this.formgroup = new FormGroup({
      producto: new FormControl( 
        movement?.IDProducto ?? '', [makeRequired]),
      
      cantidad: new FormControl(movement ? String(movement.Cantidad): '' ,[makeRequired]),
    });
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

