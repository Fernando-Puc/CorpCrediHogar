import { UnidadMedida } from './../../../../../../core/models/catalogs';
import { CommonModule } from '@angular/common';
import { Component, Inject, ChangeDetectorRef } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { NgSelectModule } from '@ng-select/ng-select';
import { TextInputComponent } from '../../../../../generic components/input/input.component.';
import { ActionButtonComponent } from '../../../../../generic components/actionButton/actionButton.component';
import { makeRequired } from '../../../../../../core/validators/makeRequired.validator';
import { getWarehousesDto } from '../../../../../../core/models/catalogs';
import { getproductsDto } from '../../../../../../core/models/products';
import { PurchaseMovementDraft, PurchaseMovementView } from '../../../../../../core/models/purchases';
import { ProductsService } from '../../../../../../core/services/products.service';
import { Createproducts } from '../../../../productos/createproducts/createproducts';
import { calculateMovement, round2 } from '../../../../../../core/utils/purchase-calc';
import { numberValidator } from '../../../../../../core/validators/numberValidator';
import { decimalValidator } from '../../../../../../core/validators/decimalValidator';

export interface PurchaseMovementDialogData {
  products: getproductsDto[];
  warehouses: getWarehousesDto[];
  movement?: PurchaseMovementView;
  draft?: PurchaseMovementDraft | null;
}

@Component({
  selector: 'app-addpurchasemovement',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgSelectModule, TextInputComponent, ActionButtonComponent],
  templateUrl: './addpurchasemovement.html',
  styleUrl: './addpurchasemovement.scss',
})
export class Addpurchasemovement {
  formGroup: FormGroup;
  products: getproductsDto[];
  warehouses: getWarehousesDto[];
  isEdit: boolean;
  errorMessage: string = '';

  descuentoOptions = [
    { value: 'porcentaje', label: '%' },
    { value: 'importe', label: '$' },
  ];

  ivaOptions = [
    { value: 0.16, label: '16 %' },
    { value: 0, label: '0 %' },
  ];

  constructor(
    private dialogRef: MatDialogRef<Addpurchasemovement, PurchaseMovementView>,
    @Inject(MAT_DIALOG_DATA) public data: PurchaseMovementDialogData,
    private dialog: MatDialog,
    private productsService: ProductsService,
    private changeDetectorRef: ChangeDetectorRef,
  ) {
    this.products = data.products;
    this.warehouses = data.warehouses;
    this.isEdit = !!data.movement;

    const m = data.movement;
    // Si el porcentaje no da el descuento exacto, se capturó por importe.
    const porImporte = !!m && round2(m.Neto * (m.DescuentoPorcentaje / 100)) !== m.Descuento;

    this.formGroup = new FormGroup({
      producto: new FormControl(m?.IDProducto ?? '', [makeRequired]),
      almacen: new FormControl(m?.IDAlmacen ?? '', [makeRequired]),
      cantidad: new FormControl(m ? String(m.Cantidad) : '', [makeRequired, numberValidator]),
      precio: new FormControl(m ? String(m.Precio) : '', [makeRequired, decimalValidator]),
      tipoDescuento: new FormControl(porImporte ? 'importe' : 'porcentaje'),
      descuentoPorcentaje: new FormControl(m ? String(porImporte ? m.Descuento : m.DescuentoPorcentaje) : '0'),
      tasaIVA: new FormControl(m?.TasaIVA ?? 0.16),
    });

    // Recupera el producto que quedó sin guardar.
    if (data.draft) {
      this.formGroup.patchValue(data.draft);
    }
  }


  searchProduct = (term: string, item: getproductsDto): boolean => {
    return `${item.codigo} ${item.nombre}`.toLowerCase().includes(term.trim().toLowerCase());
  };

  searchWarehouse = (term: string, item: getWarehousesDto): boolean => {
  return `${item.Codigo} ${item.Nombre}`.toLowerCase().includes(term.trim().toLowerCase());
};

  // Abre el formulario de producto encima y selecciona el que se creó.
  openCreateProduct(): void {
    const dialogRef = this.dialog.open<Createproducts, void, number>(Createproducts, {
      width: '1000px',
      maxWidth: '90vw',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe(IDProducto => {
      if (!IDProducto) return;

      this.productsService.getProducts().subscribe({
        next: response => {
          // También actualiza la lista que usa la compra.
          this.data.products.splice(0, this.data.products.length, ...response.data);
          this.products = [...response.data];
          // El ng-select debe tener la lista nueva antes de seleccionar.
          this.changeDetectorRef.detectChanges();
          this.formGroup.patchValue({ producto: IDProducto });
          this.changeDetectorRef.markForCheck();
        },
        error: () => {
          this.errorMessage = 'El producto se registró, pero no se pudo actualizar la lista';
          this.changeDetectorRef.markForCheck();
        },
      });
    });
  }

  get preview() {
    const v = this.formGroup.value;
    const descuento = Number(v.descuentoPorcentaje) || 0;
    const esImporte = v.tipoDescuento === 'importe';

    return calculateMovement(
      Number(v.cantidad) || 0,
      Number(v.precio) || 0,
      esImporte ? 0 : descuento,
      Number(v.tasaIVA ?? 0),
      esImporte ? descuento : undefined,
    );
  }

  // Reinicia el valor para no confundir pesos con porcentaje.
  onDiscountTypeChange(): void {
    this.formGroup.patchValue({ descuentoPorcentaje: '0' });
  }

  onSave(): void {
    this.errorMessage = '';

    if (this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      return;
    }

    const v = this.formGroup.value;
    const cantidad = Number(v.cantidad);
    const precio = Number(v.precio);
    const descuento = Number(v.descuentoPorcentaje || 0);
    const esImporte = v.tipoDescuento === 'importe';
    const neto = round2(cantidad * precio);
    const tasa = Number(v.tasaIVA ?? 0.16);

    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      this.errorMessage = 'La cantidad debe ser mayor a 0';
      return;
    }
    if (!Number.isFinite(precio) || precio < 0) {
      this.errorMessage = 'El precio no es válido';
      return;
    }
    if (!Number.isFinite(descuento) || descuento < 0) {
      this.errorMessage = 'El descuento no es válido';
      return;
    }
    if (esImporte ? descuento > neto : descuento > 100) {
      this.errorMessage = esImporte
        ? 'El descuento no puede ser mayor al importe del producto'
        : 'El descuento debe estar entre 0 y 100';
      return;
    }

    const producto = this.products.find(p => p.IDProducto === Number(v.producto));
    const almacen = this.warehouses.find(w => w.IDAlmacen === Number(v.almacen));
    const pct = !esImporte ? descuento : neto > 0 ? round2((descuento / neto) * 100) : 0;
    const calc = calculateMovement(cantidad, precio, pct, tasa, esImporte ? descuento : undefined);

    this.dialogRef.close({
      IDProducto: Number(v.producto),
      IDAlmacen: Number(v.almacen),
      CodigoProducto: producto ? `${producto.codigo}` : '',
      NombreProducto: producto ? `${producto.nombre}` : '',
      UnidadMedidaProducto: producto ? `${producto.unidadMedida.nombre}`: '',
      CodigoAlmacen: almacen ? `${almacen.Codigo}` : '',
      NombreAlmacen: almacen ? `${almacen.Nombre}` : '',
      Cantidad: cantidad,
      Precio: precio,
      DescuentoPorcentaje: pct,
      TasaIVA: tasa,
      Neto: calc.neto,
      Descuento: calc.descuento,
      IVA: calc.iva,
      Total: calc.total,
    });
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}
