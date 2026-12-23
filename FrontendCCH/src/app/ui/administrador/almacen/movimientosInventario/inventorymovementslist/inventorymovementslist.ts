
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { CommonModule } from '@angular/common';
import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { ActionButtonComponent } from '../../../../generic components/actionButton/actionButton.component';
import { SafeHtmlPipe } from '../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { getInventoryMovementDto } from '../../../../../core/models/inventorymovements';
import { EmpresaSelect } from '../../../../../core/models/catalogs';
import { cancelIcon, chevronLeftIcon, chevronRightIcon, eyeIcon, trashIcon } from '../../../../../core/shared/shared/constants/icons.constants';
import { InventoryMovementsService } from '../../../../../core/services/inventorymovements.service';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { ConfirmDeleteComponent } from '../../../../dialog/confirm-delete/confirm-delete.component';
import { CANCEL_DIALOG_MOVIMIENTOINVENTARIO, DELETE_DIALOG_MOVIMIENTOINVENTARIO } from '../../../../../core/models/dialog';
import { Viewinventorymovement } from '../viewinventorymovement/viewinventorymovement';
import * as XLSX from 'xlsx-js-style';

@Component({
  selector: 'app-inventorymovementslist',
  imports: [FormsModule, CommonModule, NgSelectModule, ActionButtonComponent, SafeHtmlPipe],
  templateUrl: './inventorymovementslist.html',
  styleUrl: './inventorymovementslist.scss',
})
export class Inventorymovementslist implements OnInit {

  movements: getInventoryMovementDto[] = [];
  filteredMovements: getInventoryMovementDto[] = [];
  pageIndex: number = 0;
  pageSize: number = 15;
  movementsCount: number = 0;
  numberOfPages: number = 0;
  searchTerm: string = '';
  companies: EmpresaSelect[] = [];
  selectedCompanyId: number | null = null;
  isresult: boolean = true;
  isloading: boolean = true;
  errorMessage: string = '';
  paginationIcons = { left: chevronLeftIcon, right: chevronRightIcon };
  actionIcons = [eyeIcon, trashIcon, cancelIcon];

  constructor(
    private router: Router,
    private service: InventoryMovementsService,
    private ChangeDetectorRef: ChangeDetectorRef,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.getAllMovements();
  }

  getAllMovements(): void {
    this.isloading = true;

    this.service.getMovements().subscribe({
      next: response => {
        this.movements = Array.isArray(response.data) ? [...response.data] : [];
        this.loadCompanies();
        this.isresult = this.movements.length > 0;
        this.isloading = false;
        this.filterMovements(this.searchTerm);
        this.ChangeDetectorRef.markForCheck();
      },
      error: () => {
        this.movements = [];
        this.filteredMovements = [];
        this.pageIndex = 0;
        this.movementsCount = 0;
        this.numberOfPages = 0;
        this.isresult = false;
        this.isloading = false;
        this.errorMessage = 'No se pudieron obtener los movimientos de inventario';
        this.ChangeDetectorRef.markForCheck();
      }
    });
  }

  // Obtiene las empresas que tienen movimientos registrados, sin repetir.
  loadCompanies(): void {
    const companiesMap = new Map<number, EmpresaSelect>();
    this.movements.forEach(movement => {
      if (movement.empresa) {
        companiesMap.set(movement.empresa.IDEmpresa, movement.empresa);
      }
    });

    this.companies = [...companiesMap.values()].sort((companyA, companyB) =>
      companyA.Nombre.localeCompare(companyB.Nombre)
    );

    if (this.selectedCompanyId !== null && !companiesMap.has(this.selectedCompanyId)) {
      this.selectedCompanyId = null;
    }
  }

  updatePagination(): void {
    this.movementsCount = this.filteredMovements.length;
    this.numberOfPages = this.movementsCount > 0
      ? Math.ceil(this.movementsCount / this.pageSize)
      : 0;

    if (this.numberOfPages === 0) {
      this.pageIndex = 0;
    }
  }

  filterMovements(term: string): void {
    const normalizedTerm = term.trim().toLowerCase();

    this.filteredMovements = this.movements.filter(movement => {
      if (this.selectedCompanyId !== null && movement.empresa?.IDEmpresa !== this.selectedCompanyId) {
        return false;
      }

      if (!normalizedTerm) {
        return true;
      }

      const movementValues = [
        movement.Serie,
        movement.Folio,
        movement.empresa?.Nombre,
        movement.almacen?.Nombre,
        movement.TipoMovimiento,
        movement.FechaRegistro,
        movement.Estado
      ];

      return movementValues.some(value =>
        String(value ?? '').toLowerCase().includes(normalizedTerm)
      );
    });

    this.pageIndex = 0;
    this.updatePagination();
  }

  onSearch(): void {
    this.filterMovements(this.searchTerm);
  }

  onInputChange(): void {
    if (!this.searchTerm.trim()) {
      this.filterMovements('');
    }
  }

  onCompanyChange(): void {
    // Al limpiar el select, ng-select puede devolver undefined.
    this.selectedCompanyId = this.selectedCompanyId ?? null;
    this.filterMovements(this.searchTerm);
  }

  getPagedData(): getInventoryMovementDto[] {
    const start = this.pageIndex * this.pageSize;
    const end = start + this.pageSize;

    return this.filteredMovements.slice(start, end);
  }

  nextPage(): void {
    if (this.pageIndex < this.numberOfPages - 1) {
      this.pageIndex++;
    }
  }

  previousPage(): void {
    if (this.pageIndex > 0) {
      this.pageIndex--;
    }
  }

  isCancelled(movement: getInventoryMovementDto): boolean {
    return String(movement.Estado ?? '').toLowerCase() === 'cancelado';
  }

  navigateToAddNew(): void {
    this.router.navigate(['administrador/almacen/crearmovimiento']);
  }

  cancelMovement(IDMovementInventory: number): void {
    const dialogRef = this.dialog.open(ConfirmDeleteComponent, {
      width: '30%',
      data: CANCEL_DIALOG_MOVIMIENTOINVENTARIO,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.errorMessage = '';

        this.service.cancelMovement(IDMovementInventory).subscribe({
          next: () => this.getAllMovements(),
          error: err => {
            this.errorMessage = err?.error.message ?? 'No se pudo cancelar el movimiento de inventario';
            this.ChangeDetectorRef.markForCheck();
          }
        });
      }
    });
  }

  viewMovement(IDMovimientoInventario: number): void {
    this.dialog.open(Viewinventorymovement, {
      width: '480px',
      maxWidth: '90vw',
      panelClass: 'dialog-wide',
      data: IDMovimientoInventario
    });
  }

  deleteMovement(IDMovementInventory: number): void {
    const dialogRef = this.dialog.open(ConfirmDeleteComponent, {
      width: '30%',
      data: DELETE_DIALOG_MOVIMIENTOINVENTARIO,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.errorMessage = '';

        this.service.deleteMovement(IDMovementInventory).subscribe({
          next: () => this.getAllMovements(),
          error: err => {
            this.errorMessage = err?.error?.message ?? 'No se pudo eliminar el movimiento de inventario';
            this.ChangeDetectorRef.markForCheck();
          }
        });
      }
    });
  }


  exportToExcel(): void {
    if (this.filteredMovements.length === 0) {
      return;
    }

    const movementsData = this.filteredMovements.map(movement => ({
      ID: movement.IDMovimientoInventario ?? '',
      Fecha: movement.FechaRegistro
        ? new Date(movement.FechaRegistro).toLocaleDateString('es-MX', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            timeZone: 'UTC'
          })
        : '',
      Serie: movement.Serie ?? '',
      Folio: movement.Folio ?? '',
      Empresa: movement.empresa?.Nombre ?? '',
      Almacén: movement.almacen?.Nombre ?? '',
      'Tipo de movimiento': movement.TipoMovimiento ?? '',
      Estado: movement.Estado ?? ''
    }));

    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([
      ['SISTEMA CREDIHOGAR'],
      ['REPORTE DE MOVIMIENTOS DE INVENTARIO'],
      ['Listado general de movimientos de inventario registrados'],
      [`Fecha de generación: ${new Date().toLocaleDateString('es-MX')}`],
      [],
      Object.keys(movementsData[0])
    ]);

    // Agregar los registros a partir de la fila 7.
    XLSX.utils.sheet_add_json(worksheet, movementsData, {
      origin: 'A7',
      skipHeader: true
    });

    // Combinar celdas del encabezado.
    worksheet['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 7 } },
      { s: { r: 3, c: 0 }, e: { r: 3, c: 7 } }
    ];

    // Ancho de columnas.
    worksheet['!cols'] = [
      { wch: 10 },
      { wch: 18 },
      { wch: 12 },
      { wch: 12 },
      { wch: 35 },
      { wch: 35 },
      { wch: 25 },
      { wch: 18 }
    ];

    // Estilo general del encabezado.
    const titleStyle = {
      font: {
        bold: true,
        color: { rgb: 'FFFFFF' },
        sz: 14
      },
      fill: {
        fgColor: { rgb: 'FF5252' }
      },
      alignment: {
        horizontal: 'center',
        vertical: 'center'
      }
    };

    // Estilo del título principal.
    if (worksheet['A1']) {
      worksheet['A1'].s = {
        ...titleStyle,
        font: {
          bold: true,
          color: { rgb: 'FFFFFF' },
          sz: 16
        }
      };
    }

    // Estilo del subtítulo.
    if (worksheet['A2']) {
      worksheet['A2'].s = titleStyle;
    }

    // Estilo de descripción.
    if (worksheet['A3']) {
      worksheet['A3'].s = {
        font: {
          italic: true,
          color: { rgb: '666666' },
          sz: 11
        },
        alignment: {
          horizontal: 'center',
          vertical: 'center'
        }
      };
    }

    // Estilo de fecha de generación.
    if (worksheet['A4']) {
      worksheet['A4'].s = {
        font: {
          color: { rgb: '666666' },
          sz: 10
        },
        alignment: {
          horizontal: 'right',
          vertical: 'center'
        }
      };
    }

    // Estilo de encabezados de tabla.
    const headerRow = 5;

    for (let col = 0; col < 8; col++) {
      const cellAddress = XLSX.utils.encode_cell({
        r: headerRow,
        c: col
      });

      if (worksheet[cellAddress]) {
        worksheet[cellAddress].s = {
          font: {
            bold: true,
            color: { rgb: 'FFFFFF' },
            sz: 11
          },
          fill: {
            fgColor: { rgb: 'FF5252' }
          },
          alignment: {
            horizontal: 'center',
            vertical: 'center',
            wrapText: true
          },
          border: {
            top: { style: 'thin', color: { rgb: 'FF5252' } },
            bottom: { style: 'thin', color: { rgb: 'FF5252' } },
            left: { style: 'thin', color: { rgb: 'FF5252' } },
            right: { style: 'thin', color: { rgb: 'FF5252' } }
          }
        };
      }
    }

    // Estilo de los registros.
    const borderStyle = {
      top: { style: 'thin', color: { rgb: 'D9D9D9' } },
      bottom: { style: 'thin', color: { rgb: 'D9D9D9' } },
      left: { style: 'thin', color: { rgb: 'D9D9D9' } },
      right: { style: 'thin', color: { rgb: 'D9D9D9' } }
    };

    // Los datos comienzan en la fila 7 (índice 6).
    for (let row = 6; row < movementsData.length + 6; row++) {
      for (let col = 0; col < 8; col++) {
        const cellAddress = XLSX.utils.encode_cell({
          r: row,
          c: col
        });

        if (worksheet[cellAddress]) {
          worksheet[cellAddress].s = {
            alignment: {
              vertical: 'center',
              horizontal: 'left'
            },
            border: borderStyle
          };
        }
      }
    }

    // Filtro automático sobre encabezados y registros.
    worksheet['!autofilter'] = {
      ref: `A6:H${movementsData.length + 6}`
    };

    // Altura de filas.
    worksheet['!rows'] = [
      { hpt: 25 },
      { hpt: 22 },
      { hpt: 20 },
      { hpt: 18 },
      { hpt: 8 },
      { hpt: 30 }
    ];

    // Crear libro.
    const workbook: XLSX.WorkBook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      'Movimientos'
    );

    // Nombre del archivo.
    const fecha = new Date();

    const fechaArchivo = [
      fecha.getFullYear(),
      String(fecha.getMonth() + 1).padStart(2, '0'),
      String(fecha.getDate()).padStart(2, '0')
    ].join('-');

    XLSX.writeFile(
      workbook,
      `Movimientos_Inventario_${fechaArchivo}.xlsx`
    );
  }
}
