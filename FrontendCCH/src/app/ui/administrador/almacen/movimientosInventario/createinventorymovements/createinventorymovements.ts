import { Empresas, EmpresaSelect, getWarehousesDto } from './../../../../../core/models/catalogs';
import { CommonModule } from '@angular/common';
import { CreateInventoryMovement, InventoryMovementView } from './../../../../../core/models/inventorymovements';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { TextInputComponent } from '../../../../generic components/input/input.component.';
import { ActionButtonComponent } from '../../../../generic components/actionButton/actionButton.component';
import { SafeHtmlPipe } from '../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { getproductsDto } from '../../../../../core/models/products';
import { editIcon, trashIcon } from '../../../../../core/shared/shared/constants/icons.constants';
import { CatalogsService } from '../../../../../core/services/catalogs.service';
import { ProductsService } from '../../../../../core/services/products.service';
import { InventoryMovementsService } from '../../../../../core/services/inventorymovements.service';
import { SeriesService } from '../../../../../core/services/series.service';
import { UpperAlphanumericValidator } from '../../../../../core/validators/AlphanumericUpper.validator';
import { lengthValidator } from '../../../../../core/validators/length.validator';
import { catchError, debounceTime, filter, of, switchMap, tap } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { makeRequired } from '../../../../../core/validators/makeRequired.validator';
import { ResponseGet } from '../../../../../core/models/responses';
import { Addinventorymovement, InventoryMovementDialogData } from './addinventorymovement/addinventorymovement';
import { HttpErrorResponse } from '@angular/common/http';
import { ConfirmUnsavedComponent } from '../../../../dialog/confirm-unsaved/confirm-unsaved.component';
import { UNSAVED_DIALOG } from '../../../../../core/models/dialog';

@Component({
  selector: 'app-createinventorymovements',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, NgSelectModule, TextInputComponent, ActionButtonComponent, SafeHtmlPipe],
  templateUrl: './createinventorymovements.html',
  styleUrl: './createinventorymovements.scss',
})
export class Createinventorymovements implements OnInit{
  formgroup: FormGroup;
  tiposMovimiento = [
  { Nombre: 'Entrada', Valor: 'Entrada' },
  { Nombre: 'Salida', Valor: 'Salida' }
];

  companies: EmpresaSelect[] = [];
  warehouses: getWarehousesDto[] = [];
  filteredWarehouses: getWarehousesDto[]= [];
  destinatioWarehouses: getWarehousesDto[] = [];

  products: getproductsDto[] = [];
  movements: InventoryMovementView[] = [];
  totalProductos = 0;
  errorMessage: string = '';
  isSaving: boolean = false;
  serieAutomatica: boolean = true;
  actionIcons = [editIcon, trashIcon];

  constructor(private router: Router, private catalogs: CatalogsService, private productss: ProductsService, private movementservice: InventoryMovementsService,
    private seriesService: SeriesService, private dialog: MatDialog, private changeDetectorRef: ChangeDetectorRef
  ){
    this.formgroup = new FormGroup({
      serie: new FormControl('', [makeRequired, UpperAlphanumericValidator, lengthValidator({ min: 1, max: 10 })]),
      folio: new FormControl('', [makeRequired]),
      empresa: new FormControl('', [makeRequired]),
      almacen: new FormControl('', [makeRequired]),
      tipoMovimiento: new FormControl('', [makeRequired]),
      notas: new FormControl('', []),
    });
  }

  ngOnInit(): void {
    // Con serie manual, busca el folio que sigue en la serie escrita.
    this.formgroup.get('serie')!.valueChanges.pipe(
      filter(() => !this.serieAutomatica),
      tap(() => this.formgroup.patchValue({ folio: '' })),
      debounceTime(400),
      switchMap(serie => this.formgroup.get('serie')!.valid
        ? this.seriesService.getNextFolio('movimientos', serie).pipe(catchError(() => of(null)))
        : of(null)),
    ).subscribe(response => {
      if (response) this.formgroup.patchValue({ folio: response.data });
      this.changeDetectorRef.markForCheck();
    });

    this.seriesService.getSeries().subscribe({
      next: ({ data }) => {
        const config = data.find(s => s.Modulo === 'movimientos');
        this.serieAutomatica = config?.SerieAutomatica ?? true;
        if (this.serieAutomatica) {
          this.formgroup.patchValue({ serie: config?.Serie, folio: config?.SiguienteFolio });
        }
        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        this.errorMessage = 'No se pudo cargar la serie';
        this.changeDetectorRef.markForCheck();
      }
    });

    this.catalogs.getWarehouses().subscribe({
      next: (response: ResponseGet<getWarehousesDto[]>) => {
        this.warehouses = response.data;

        const companiesMap = new Map<number, EmpresaSelect>();
        this.warehouses.forEach(warehouse => {
          const company = warehouse.empresa;

          if (company && !companiesMap.has(company.IDEmpresa)){
            companiesMap.set(company.IDEmpresa, {
              IDEmpresa: company.IDEmpresa,
              Folio: company.Folio,
              Nombre: company.Nombre
            });
          }
        });

        this.companies = Array.from(companiesMap.values());
        this.changeDetectorRef.markForCheck();
      },

      error: () => {
        this.errorMessage = 'No se pudieron cargar los alamcenes';
        this.changeDetectorRef.markForCheck();
      }
    });

    this.productss.getProducts().subscribe({
      next: (response: ResponseGet<getproductsDto[]>) => {
        this.products = response.data;
        this.changeDetectorRef.markForCheck();
      }
    });
  }

  onCompanyChange(): void{
    const IDEmpresa = Number(this.formgroup.get('empresa')?.value);

    this.filteredWarehouses = this.warehouses.filter(
      warehouse => Number(warehouse.empresa?.IDEmpresa) === IDEmpresa
    );

    this.destinatioWarehouses = [...this.filteredWarehouses];
    this.formgroup.patchValue({
      almacen: ''
    })

    this.movements = [];
    this.calcularTotales();

    this.changeDetectorRef.markForCheck();
  }

  searchCompany = (term: string, item: Empresas): boolean => {
    return `${item.Folio} ${item.Nombre}`.toLowerCase().includes(term.trim().toLowerCase());
  };

  searchWarehouse = (term: string, item: getWarehousesDto): boolean => {
    return `${item.Codigo} ${item.Nombre}`.toLowerCase().includes(term.trim().toLowerCase());
  };

  openMovementDialog(index?: number): void{
    const IDAlmacen = Number(this.formgroup.get('almacen')?.value);

    if(!IDAlmacen){
      this.errorMessage = 'Selecciona primero el almacén de origen';
      return;
    }

    const tipoMovimiento = this.formgroup.get('tipoMovimiento')?.value;

    if (!tipoMovimiento) {
      this.errorMessage = 'Selecciona primero el tipo de movimiento';
      return;
    }

    const data: InventoryMovementDialogData = {
      products: this.products,
      movement: index !== undefined ? this.movements[index] : undefined,
      IDAlmacen,
      NombreAlmacen: this.warehouses.find(w => Number(w.IDAlmacen) === IDAlmacen)?.Nombre ?? '',
      tipoMovimiento,
    };

    const dialogRef = this.dialog.open(Addinventorymovement, {
      width: '750px',
      maxWidth: '90vw',
      maxHeight: '90vh',
      data,
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((result?: InventoryMovementView) => {
      if (!result) return;

      const duplicated = this.movements.some((movement, i) =>
        movement.IDProducto === result.IDProducto && i !== index);

      if(duplicated) {
        this.errorMessage = 'Este producto ya fue agregado al traspaso';
        this.changeDetectorRef.markForCheck();
        return;
      }

      this.errorMessage = '';

      if(index !== undefined){
        this.movements = this.movements.map((movement, i) =>
        i === index ? result: movement);
      }else{
        this.movements = [...this.movements, result];
      }

      this.calcularTotales();
      this.changeDetectorRef.markForCheck();
    });
  }

  eliminarMovimiento(index: number):void {
    this.movements = this.movements.filter((_, i) => i !==index);
    this.calcularTotales();
    this.changeDetectorRef.markForCheck();
  }

  calcularTotales(): void{
    this.totalProductos = this.movements.reduce(
      (total, movement) => total + movement.Cantidad, 0
    );
  }

  onSubmit(): void{
    this.errorMessage = '';

    if(this.formgroup.invalid){
      this.formgroup.markAllAsTouched();
      return;
    }

    if(this.movements.length === 0){
      this.errorMessage = 'Debes agregar al menos un producto en el movimiento de inventario';
      return;
    }

    const IDEmpresa = Number(this.formgroup.value.empresa);
    const IDAlmacen = Number(this.formgroup.value.almacen);

    const createInventoryMovement: CreateInventoryMovement = {
      Serie: this.formgroup.value.serie,
      Folio: this.formgroup.value.folio,
      IDEmpresa,
      IDAlmacen,
      FechaRegistro: this.getCurrentDate(),
      TipoMovimiento: this.formgroup.value.tipoMovimiento,
      Notas: this.formgroup.value.notas,
      detalle: this.movements.map(movement => ({
        IDProducto: movement.IDProducto,
        Cantidad: movement.Cantidad,
      })),
    };

    this.isSaving = true;

    this.movementservice.createMovement(createInventoryMovement).subscribe({
      next: () => {
        this.router.navigate(['administrador/almacen/movimientos']);
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving = false;
        this.errorMessage = error.error?.message ?? 'No se pudo registrar el movimiento de inventario';
        this.changeDetectorRef.markForCheck();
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
    this.router.navigate(['administrador/almacen/movimientos']);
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

