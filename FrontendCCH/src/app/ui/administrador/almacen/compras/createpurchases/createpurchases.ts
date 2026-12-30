import { EmpresaSelect, getEmpresaDto, getWarehouseDto } from './../../../../../core/models/catalogs';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { TextInputComponent } from '../../../../generic components/input/input.component.';
import { ActionButtonComponent } from '../../../../generic components/actionButton/actionButton.component';
import { SafeHtmlPipe } from '../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { editIcon, trashIcon } from '../../../../../core/shared/shared/constants/icons.constants';
import { getProvidersDto, getWarehousesDto} from '../../../../../core/models/catalogs';
import { getproductsDto } from '../../../../../core/models/products';
import { createPurchaseDto, PurchaseMovementDraft, PurchaseMovementView } from '../../../../../core/models/purchases';
import { ResponseGet } from '../../../../../core/models/responses';
import { makeRequired } from '../../../../../core/validators/makeRequired.validator';
import { CatalogsService } from '../../../../../core/services/catalogs.service';
import { ProductsService } from '../../../../../core/services/products.service';
import { PurchasesService } from '../../../../../core/services/purchases.service';
import { SeriesService } from '../../../../../core/services/series.service';
import { UpperAlphanumericValidator } from '../../../../../core/validators/AlphanumericUpper.validator';
import { lengthValidator } from '../../../../../core/validators/length.validator';
import { round2 } from '../../../../../core/utils/purchase-calc';
import { ConfirmUnsavedComponent } from '../../../../dialog/confirm-unsaved/confirm-unsaved.component';
import { UNSAVED_DIALOG } from '../../../../../core/models/dialog';
import { Addpurchasemovement, PurchaseMovementDialogData } from './addpurchasemovement/addpurchasemovement';
import { catchError, map, Observable, of } from 'rxjs';

@Component({
  selector: 'app-createpurchases',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    NgSelectModule,
    TextInputComponent,
    ActionButtonComponent,
    SafeHtmlPipe,
  ],
  templateUrl: './createpurchases.html',
  styleUrl: './createpurchases.scss',
})
export class Createpurchases implements OnInit {
  formgroup: FormGroup;
  providers: getProvidersDto[] = [];
  products: getproductsDto[] = [];
  companies: EmpresaSelect[] = [];
  warehouses: getWarehousesDto[] = [];
  movimientos: PurchaseMovementView[] = [];
  filteredWarehouses: getWarehousesDto[] = [];

  subtotal = 0;
  descuentos = 0;
  impuestos = 0;
  total = 0;
  totalProductos = 0;

  errorMessage: string = '';
  isSaving: boolean = false;
  serieAutomatica: boolean = true;
  IDBorrador: number | null = null;
  productoPendiente: PurchaseMovementDraft | null = null;
  private salirSinGuardar: boolean = false;
  actionIcons = [editIcon, trashIcon];

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private catalogs: CatalogsService,
    private productss: ProductsService,
    private purchasesservice: PurchasesService,
    private seriesService: SeriesService,
    private dialog: MatDialog,
    private ChangeDetectorRef: ChangeDetectorRef,
  ) {
    this.formgroup = new FormGroup({
      empresa: new FormControl('', [makeRequired]),
      serie: new FormControl('', [makeRequired, UpperAlphanumericValidator, lengthValidator({ min: 1, max: 10 })]),
      folio: new FormControl('', [makeRequired]),
      proveedor: new FormControl('', [makeRequired]),
      concepto: new FormControl('Compra', [makeRequired]),
    });
  }

  ngOnInit(): void {
    this.seriesService.getSeries().subscribe({
      next: ({ data }) => {
        const config = data.find(s => s.Modulo === 'compras');
        this.serieAutomatica = config?.SerieAutomatica ?? true;
        if (this.serieAutomatica) {
          this.formgroup.patchValue({ serie: config?.Serie });
        }
        this.ChangeDetectorRef.markForCheck();
      },
      error: () => {
        this.errorMessage = 'No se pudo cargar la serie';
        this.ChangeDetectorRef.markForCheck();
      }
    });

    const IDCompra = Number(this.route.snapshot.paramMap.get('IDCompra'));
    if (IDCompra) this.cargarBorrador(IDCompra);

    this.catalogs.getProviders().subscribe((response: ResponseGet<getProvidersDto[]>) => {
      this.providers = response.data;
      this.ChangeDetectorRef.markForCheck();
    });

    this.catalogs.getWarehouses().subscribe((response: ResponseGet<getWarehousesDto[]>) => {
      this.warehouses = response.data;
      this.filtrarAlmacenes();

      this.companies= Array.from(
        new Map(this.warehouses.map(w => [
            w.empresa.IDEmpresa,
            {
              IDEmpresa: w.empresa.IDEmpresa,
              Folio: w.empresa.Folio,
              Nombre: w.empresa.Nombre
            }
          ])
        ).values()
      );
      this.ChangeDetectorRef.markForCheck();
    });

    this.productss.getProducts().subscribe((response: ResponseGet<getproductsDto[]>) => {
      this.products = response.data;
      this.ChangeDetectorRef.markForCheck();
    });
  }


  openMovementDialog(index?: number): void {
    const empresaId = Number(this.formgroup.get('empresa')?.value);

    if (!empresaId) {
      this.formgroup.get('empresa')?.markAsTouched();
      this.errorMessage = 'Primero debes seleccionar una empresa';
      return;
    }

    if (this.filteredWarehouses.length === 0) {
      this.errorMessage = 'La empresa seleccionada no tiene almacenes disponibles';
      return;
    }

    this.errorMessage = '';

    const data: PurchaseMovementDialogData = {
      products: this.products,
      warehouses: this.filteredWarehouses,
      movement: index !== undefined ? this.movimientos[index] : undefined,
      draft: index === undefined ? this.productoPendiente : null,
    };

    const dialogRef = this.dialog.open(Addpurchasemovement, {
      width: '750px',
      maxWidth: '90vw',
      data,
      disableClose: true,
    });

    // Al salir sin guardar, conserva lo capturado del producto nuevo.
    if (index === undefined) {
      dialogRef.beforeClosed().subscribe(result => {
        const producto = dialogRef.componentInstance?.formGroup.getRawValue();
        const tieneDatos = producto?.producto || producto?.almacen
          || producto?.cantidad || producto?.precio;

        this.productoPendiente = !result && tieneDatos ? producto : null;

        if (this.productoPendiente) {
          this.formgroup.markAsDirty();
        }
      });
    }

    dialogRef.afterClosed().subscribe((result?: PurchaseMovementView) => {
      if (!result) return;

      if (index !== undefined) {
        this.movimientos = this.movimientos.map((m, i) =>
          i === index ? result : m
        );
      } else {
        this.movimientos = [...this.movimientos, result];
      }

      this.formgroup.markAsDirty();
      this.calcularTotales();
      this.ChangeDetectorRef.markForCheck();
    });
  }

  eliminarMovimiento(index: number): void {
    this.movimientos = this.movimientos.filter((_, i) => i !== index);
    this.formgroup.markAsDirty();
    this.calcularTotales();
    this.ChangeDetectorRef.markForCheck();
  }


  calcularTotales(): void {
    this.totalProductos = this.movimientos.reduce((s, m) => s + m.Cantidad, 0);
    this.subtotal = round2(this.movimientos.reduce((s, m) => s + m.Neto, 0));
    this.descuentos = round2(this.movimientos.reduce((s, m) => s + m.Descuento, 0));
    this.impuestos = round2(this.movimientos.reduce((s, m) => s + m.IVA, 0));
    this.total = round2(this.subtotal - this.descuentos + this.impuestos);
  }

    onSubmit(): void {
    this.errorMessage = '';

    if (this.formgroup.invalid) {
      this.formgroup.markAllAsTouched();
      return;
    }

    if (this.movimientos.length === 0) {
      this.errorMessage = 'Debes agregar al menos un producto a la compra';
      return;
    }

    const empresaId = Number(this.formgroup.value.empresa);

    const almacenesValidos = this.movimientos.every(m =>
      this.filteredWarehouses.some(w => w.IDAlmacen === m.IDAlmacen)
    );

    if (!almacenesValidos) {
      this.errorMessage = 'Hay productos asignados a almacenes de otra empresa';
      return;
    }

    const createPurchase: createPurchaseDto = {
      IDBorrador: this.IDBorrador,
      Serie: this.formgroup.value.serie,
      Folio: this.formgroup.value.folio,
      IDProveedor: Number(this.formgroup.value.proveedor),
      Concepto: this.formgroup.value.concepto,
      movimientos: this.movimientos.map(m => ({
        IDProducto: m.IDProducto,
        IDAlmacen: m.IDAlmacen,
        Cantidad: m.Cantidad,
        Precio: m.Precio,
        DescuentoPorcentaje: m.DescuentoPorcentaje,
        Descuento: m.Descuento,
        TasaIVA: m.TasaIVA,
      })),
    };

    this.isSaving = true;

    this.purchasesservice.createPurchase(createPurchase).subscribe({
      next: () => {
        this.salirSinGuardar = true;
        this.router.navigate(['administrador/almacen/compras']);
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving = false;
        this.errorMessage = error.error?.message ?? 'No se pudo registrar la compra';
        this.ChangeDetectorRef.markForCheck();
      },
    });
  }

  closeDialog(): void {
    this.salirSinGuardar = true;
    this.dialog.closeAll();
    this.router.navigate(['administrador/almacen/compras']);

  }

  openDialog(): void {
    const dialogref = this.dialog.open(ConfirmUnsavedComponent, {
      width: '30%',
      data: UNSAVED_DIALOG,
      disableClose: true,
    });

    dialogref.afterClosed().subscribe(resp => {
      if (resp) {
        this.closeDialog();
      }
    });
  }

  searchProvider = (term: string, item: getProvidersDto): boolean => {
  return `${item.Codigo} ${item.Nombre} ${item.RFC}`
    .toLowerCase()
    .includes(term.trim().toLowerCase());
  };

  // Muestra solamente los almacenes de la empresa seleccionada.
  private filtrarAlmacenes(): void {
    const IDEmpresa = Number(this.formgroup.get('empresa')?.value);

    this.filteredWarehouses = this.warehouses.filter(
      w => Number(w.empresa.IDEmpresa) === IDEmpresa
    );
  }

  // Carga los datos de un borrador para continuar la compra.
  private cargarBorrador(IDCompra: number): void {
    this.purchasesservice.getPurchase(IDCompra).subscribe({
      next: ({ data }) => {
        if (data.Estado.toLowerCase() !== 'borrador') {
          this.closeDialog();
          return;
        }

        this.IDBorrador = IDCompra;
        this.movimientos = data.movimientos;
        this.productoPendiente = data.ProductoPendiente ?? null;
        this.formgroup.patchValue({
          empresa: data.empresa?.IDEmpresa ?? data.ProductoPendiente?.IDEmpresa ?? '',
          serie: data.Serie || this.formgroup.value.serie,
          folio: data.Folio ?? '',
          proveedor: data.IDProveedor ?? '',
          concepto: data.Concepto,
        });
        this.filtrarAlmacenes();
        this.calcularTotales();
        this.ChangeDetectorRef.markForCheck();
      },
      error: () => this.closeDialog(),
    });
  }

  // El borrador se guarda al salir de la pantalla.
  guardarBorrador(): void {
    this.router.navigate(['administrador/almacen/compras']);
  }

  guardarAlSalir(): boolean | Observable<boolean> {
    const form = this.formgroup.value;
    const serie = this.serieAutomatica ? null : form.serie;
    const vacio = !this.IDBorrador && !serie && !form.folio
      && !form.proveedor && this.movimientos.length === 0 && !this.productoPendiente;

    if (this.salirSinGuardar || this.isSaving || !this.formgroup.dirty || vacio) {
      return true;
    }

    return this.purchasesservice.saveDraft({
      Serie: serie || null, // La automática se asigna al registrar la compra.
      Folio: form.folio || null,
      IDProveedor: form.proveedor ? Number(form.proveedor) : null,
      Concepto: form.concepto,
      movimientos: this.movimientos,
      ProductoPendiente: this.productoPendiente
        ? { ...this.productoPendiente, IDEmpresa: Number(form.empresa) || null }
        : null,
    }, this.IDBorrador).pipe(
      map(() => true),
      catchError((error: HttpErrorResponse) => {
        this.errorMessage = error.error?.message ?? 'No se pudo guardar el borrador';
        this.ChangeDetectorRef.markForCheck();
        return of(false);
      })
    );
  }

  onCompanyChange(): void {
    this.filtrarAlmacenes();
    this.movimientos = [];

    // El almacén pertenece a la empresa anterior.
    if (this.productoPendiente) {
      this.productoPendiente.almacen = '';
    }

    this.calcularTotales();
    this.errorMessage = '';

    this.ChangeDetectorRef.markForCheck();
  }
}
