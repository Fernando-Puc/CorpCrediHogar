
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';

import { TextInputComponent } from '../../../../generic components/input/input.component.';
import { ActionButtonComponent } from '../../../../generic components/actionButton/actionButton.component';
import { SafeHtmlPipe } from '../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { editIcon, trashIcon } from '../../../../../core/shared/shared/constants/icons.constants';

import { Empresas, EmpresaSelect, getWarehousesDto } from '../../../../../core/models/catalogs';
import { getproductsDto } from '../../../../../core/models/products';
import { CreateTransfer, TransferMovementView } from '../../../../../core/models/transfers';
import { ResponseGet } from '../../../../../core/models/responses';

import { makeRequired } from '../../../../../core/validators/makeRequired.validator';
import { CatalogsService } from '../../../../../core/services/catalogs.service';
import { ProductsService } from '../../../../../core/services/products.service';
import { TransfersService } from '../../../../../core/services/transfers.service';
import { SeriesService } from '../../../../../core/services/series.service';
import { UpperAlphanumericValidator } from '../../../../../core/validators/AlphanumericUpper.validator';
import { lengthValidator } from '../../../../../core/validators/length.validator';
import { catchError, debounceTime, filter, of, switchMap, tap } from 'rxjs';

import { ConfirmUnsavedComponent } from '../../../../dialog/confirm-unsaved/confirm-unsaved.component';
import { UNSAVED_DIALOG } from '../../../../../core/models/dialog';

import {
  Addtransfermovement,
  TransferMovementDialogData
} from './addtransfermovement/addtransfermovement';

@Component({
  selector: 'app-createtransfers',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    NgSelectModule,
    TextInputComponent,
    ActionButtonComponent,
    SafeHtmlPipe,
  ],
  templateUrl: './createtransfer.html',
  styleUrl: './createtransfer.scss',
})
export class Createtransfers implements OnInit {

  formgroup: FormGroup;

  companies: EmpresaSelect[] = [];
  warehouses: getWarehousesDto[] = [];
  filteredWarehouses: getWarehousesDto[] = [];
  destinationWarehouses: getWarehousesDto[] = [];

  products: getproductsDto[] = [];
  movimientos: TransferMovementView[] = [];

  totalProductos = 0;

  errorMessage: string = '';
  isSaving: boolean = false;
  serieAutomatica: boolean = true;

  actionIcons = [editIcon, trashIcon];

  constructor(
    private router: Router,
    private catalogs: CatalogsService,
    private productss: ProductsService,
    private transfersservice: TransfersService,
    private seriesService: SeriesService,
    private dialog: MatDialog,
    private ChangeDetectorRef: ChangeDetectorRef,
  ) {
    this.formgroup = new FormGroup({
      serie: new FormControl('', [makeRequired, UpperAlphanumericValidator, lengthValidator({ min: 1, max: 10 })]),
      folio: new FormControl('', [makeRequired]),
      empresa: new FormControl('', [makeRequired]),
      almacenOrigen: new FormControl('', [makeRequired]),
      almacenDestino: new FormControl('', [makeRequired]),
      concepto: new FormControl('Traspaso', [makeRequired]),
    });
  }

  ngOnInit(): void {
    // Con serie manual, busca el folio que sigue en la serie escrita.
    this.formgroup.get('serie')!.valueChanges.pipe(
      filter(() => !this.serieAutomatica),
      tap(() => this.formgroup.patchValue({ folio: '' })),
      debounceTime(400),
      switchMap(serie => this.formgroup.get('serie')!.valid
        ? this.seriesService.getNextFolio('traspasos', serie).pipe(catchError(() => of(null)))
        : of(null)),
    ).subscribe(response => {
      if (response) this.formgroup.patchValue({ folio: response.data });
      this.ChangeDetectorRef.markForCheck();
    });

    this.seriesService.getSeries().subscribe({
      next: ({ data }) => {
        const config = data.find(s => s.Modulo === 'traspasos');
        this.serieAutomatica = config?.SerieAutomatica ?? true;
        if (this.serieAutomatica) {
          this.formgroup.patchValue({ serie: config?.Serie, folio: config?.SiguienteFolio });
        }
        this.ChangeDetectorRef.markForCheck();
      },
      error: () => {
        this.errorMessage = 'No se pudo cargar la serie';
        this.ChangeDetectorRef.markForCheck();
      }
    });

    this.catalogs.getWarehouses().subscribe({
      next: (response: ResponseGet<getWarehousesDto[]>) => {
        this.warehouses = response.data;

        const companiesMap = new Map<number, EmpresaSelect>();

        this.warehouses.forEach(warehouse => {
          const company = warehouse.empresa;

          if (company && !companiesMap.has(company.IDEmpresa)) {
            companiesMap.set(company.IDEmpresa, {
              IDEmpresa: company.IDEmpresa,
              Folio: company.Folio,
              Nombre: company.Nombre,
            });
          }
        });

        this.companies = Array.from(companiesMap.values());

        this.ChangeDetectorRef.markForCheck();
      },
      error: () => {
        this.errorMessage = 'No se pudieron cargar los almacenes';
        this.ChangeDetectorRef.markForCheck();
      }
    });

    this.productss.getProducts().subscribe({
      next: (response: ResponseGet<getproductsDto[]>) => {
        this.products = response.data;
        this.ChangeDetectorRef.markForCheck();
      },
      error: () => {
        this.errorMessage = 'No se pudieron cargar los productos';
        this.ChangeDetectorRef.markForCheck();
      }
    });
  }

  onCompanyChange(): void {

    const IDEmpresa = Number(this.formgroup.get('empresa')?.value);

    this.filteredWarehouses = this.warehouses.filter(
      warehouse => Number(warehouse.empresa?.IDEmpresa) === IDEmpresa
    );

    this.destinationWarehouses = [...this.filteredWarehouses];

    this.formgroup.patchValue({
      almacenOrigen: '',
      almacenDestino: '',
    });

    this.movimientos = [];
    this.calcularTotales();

    this.ChangeDetectorRef.markForCheck();
  }

  searchCompany = (term: string, item: Empresas): boolean => {
    return `${item.Folio} ${item.Nombre}`
      .toLowerCase()
      .includes(term.trim().toLowerCase());
  };

  searchWarehouse = (term: string, item: getWarehousesDto): boolean => {
    return `${item.Codigo} ${item.Nombre}`
      .toLowerCase()
      .includes(term.trim().toLowerCase());
  };

  openMovementDialog(index?: number): void {

    const IDAlmacenOrigen = Number(this.formgroup.get('almacenOrigen')?.value);

    if (!IDAlmacenOrigen) {
      this.errorMessage = 'Selecciona primero el almacén de origen';
      return;
    }

    const IDAlmacenDestino = Number(this.formgroup.get('almacenDestino')?.value);

    if (!IDAlmacenDestino) {
      this.errorMessage = 'Selecciona primero el almacén de destino';
      return;
    }

    if (IDAlmacenOrigen === IDAlmacenDestino) {
      this.errorMessage = 'El almacén de origen y destino deben ser diferentes';
      return;
    }

    const data: TransferMovementDialogData = {
      products: this.products,
      movement: index !== undefined ? this.movimientos[index] : undefined,
      IDAlmacenOrigen,
      NombreAlmacenOrigen: this.warehouses.find(w => Number(w.IDAlmacen) === IDAlmacenOrigen)?.Nombre ?? '',
      IDAlmacenDestino,
      NombreAlmacenDestino: this.warehouses.find(w => Number(w.IDAlmacen) === IDAlmacenDestino)?.Nombre ?? '',
    };

    const dialogRef = this.dialog.open(Addtransfermovement, {
      width: '750px',
      maxWidth: '90vw',
      maxHeight: '90vh',
      data,
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((result?: TransferMovementView) => {

      if (!result) return;

      const duplicated = this.movimientos.some((movement, i) =>
        movement.IDProducto === result.IDProducto && i !== index
      );

      if (duplicated) {
        this.errorMessage = 'Este producto ya fue agregado al traspaso';
        this.ChangeDetectorRef.markForCheck();
        return;
      }

      this.errorMessage = '';

      if (index !== undefined) {
        this.movimientos = this.movimientos.map((movement, i) =>
          i === index ? result : movement
        );
      } else {
        this.movimientos = [...this.movimientos, result];
      }

      this.calcularTotales();
      this.ChangeDetectorRef.markForCheck();
    });
  }

  eliminarMovimiento(index: number): void {
    this.movimientos = this.movimientos.filter((_, i) => i !== index);
    this.calcularTotales();
    this.ChangeDetectorRef.markForCheck();
  }

  calcularTotales(): void {
    this.totalProductos = this.movimientos.reduce(
      (total, movement) => total + movement.Cantidad,
      0
    );
  }

  onSubmit(): void {

    this.errorMessage = '';

    if (this.formgroup.invalid) {
      this.formgroup.markAllAsTouched();
      return;
    }

    if (this.movimientos.length === 0) {
      this.errorMessage = 'Debes agregar al menos un producto al traspaso';
      return;
    }

    const IDAlmacenOrigen = Number(this.formgroup.value.almacenOrigen);
    const IDAlmacenDestino = Number(this.formgroup.value.almacenDestino);

    if (IDAlmacenOrigen === IDAlmacenDestino) {
      this.errorMessage = 'El almacén de origen y destino deben ser diferentes';
      return;
    }

    const createTransfer: CreateTransfer = {
      Serie: this.formgroup.value.serie,
      Folio: this.formgroup.value.folio,
      IDAlmacenOrigen,
      IDAlmacenDestino,
      FechaRegistro: this.getCurrentDate(),
      Concepto: this.formgroup.value.concepto,
      detalle: this.movimientos.map(movement => ({
        IDProducto: movement.IDProducto,
        Cantidad: movement.Cantidad,
      })),
    };

    this.isSaving = true;

    this.transfersservice.createTransfer(createTransfer).subscribe({
      next: () => {
        this.router.navigate(['administrador/almacen/traspasos']);
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving = false;
        this.errorMessage = error.error?.message ?? 'No se pudo registrar el traspaso';
        this.ChangeDetectorRef.markForCheck();
      },
    });
  }

  getCurrentDate(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  closeDialog(): void {
    this.dialog.closeAll();
    this.router.navigate(['administrador/almacen/traspasos']);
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
}
