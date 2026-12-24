import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { ActionButtonComponent } from '../../../../generic components/actionButton/actionButton.component';
import { SafeHtmlPipe } from '../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { getPurchasesDto } from '../../../../../core/models/purchases';
import { EmpresaSelect } from '../../../../../core/models/catalogs';
import { chevronLeftIcon, chevronRightIcon, eyeIcon, trashIcon, cancelIcon, editIcon } from '../../../../../core/shared/shared/constants/icons.constants';
import { PurchasesService } from '../../../../../core/services/purchases.service';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { ConfirmDeleteComponent } from '../../../../dialog/confirm-delete/confirm-delete.component';
import { CANCEL_DIALOG_COMPRA, DELETE_DIALOG_COMPRA } from '../../../../../core/models/dialog';
import { Viewpurchases } from '../viewpurchases/viewpurchases';
import * as XLSX from 'xlsx-js-style';

@Component({
  selector: 'app-purchaseslist',
  imports: [FormsModule, CommonModule, NgSelectModule, ActionButtonComponent, SafeHtmlPipe],
  templateUrl: './purchaseslist.html',
  styleUrl: './purchaseslist.scss',
})
export class Purchaseslist implements OnInit {
  purchases: getPurchasesDto[] = [];
  filteredPurchases: getPurchasesDto[] = [];
  pageIndex: number = 0;
  pageSize: number = 15;
  purchaseCount: number = 0;
  numberOfPages: number = 0;
  searchTerm: string = '';
  companies: EmpresaSelect[] = [];
  selectedCompanyId: number | null = null;
  isresult: boolean = true;
  isloading: boolean = true;
  errorMessage: string = '';
  paginationIcons = { left: chevronLeftIcon, right: chevronRightIcon };
  actionIcons = [eyeIcon, trashIcon, cancelIcon, editIcon];

  constructor(
    private router: Router,
    private service: PurchasesService,
    private changeDetectorRef: ChangeDetectorRef,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.getAllPurchases();
  }

  getAllPurchases(): void {
    this.isloading = true;
    this.service.getPurchases().subscribe({
      next: response => {
        // el backend ya las manda ordenadas por fecha, de la más reciente a la más antigua
        this.purchases = Array.isArray(response.data) ? [...response.data] : [];
        this.loadCompanies();
        this.isresult = this.purchases.length > 0;
        this.isloading = false;
        this.filterPurchases(this.searchTerm);
        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        this.purchases = [];
        this.filteredPurchases = [];
        this.pageIndex = 0;
        this.purchaseCount = 0;
        this.numberOfPages = 0;
        this.isresult = false;
        this.isloading = false;
        this.changeDetectorRef.markForCheck();
      }
    });
  }

  // Obtiene las empresas que tienen compras registradas, sin repetir.
  loadCompanies(): void {
    const companiesMap = new Map<number, EmpresaSelect>();
    this.purchases.forEach(purchase => {
      if (purchase.empresa) {
        companiesMap.set(purchase.empresa.IDEmpresa, purchase.empresa);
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
    this.purchaseCount = this.filteredPurchases.length;
    this.numberOfPages = this.purchaseCount > 0 ? Math.ceil(this.purchaseCount / this.pageSize) : 0;
    if (this.numberOfPages === 0) {
      this.pageIndex = 0;
    }
  }

  filterPurchases(term: string): void {
    const normalizedTerm = term.trim().toLowerCase();

    this.filteredPurchases = this.purchases.filter(purchase => {
      if (this.selectedCompanyId !== null && purchase.empresa?.IDEmpresa !== this.selectedCompanyId) {
        return false;
      }

      if (!normalizedTerm) {
        return true;
      }

      const purchaseValues = [
        purchase.Serie,
        purchase.Folio,
        purchase.empresa?.Nombre,
        purchase.proveedor?.Nombre,
        purchase.Concepto,
        purchase.FechaRegistro,
        this.getEstado(purchase),
        purchase.Total
      ];
      return purchaseValues.some(value => String(value ?? '').toLowerCase().includes(normalizedTerm));
    });

    this.pageIndex = 0;
    this.updatePagination();
  }

  onSearch(): void {
    this.filterPurchases(this.searchTerm);
  }

  onInputChange(): void {
    if (!this.searchTerm.trim()) {
      this.filterPurchases('');
    }
  }

  onCompanyChange(): void {
    // Al limpiar el select, ng-select puede devolver undefined.
    this.selectedCompanyId = this.selectedCompanyId ?? null;
    this.filterPurchases(this.searchTerm);
  }

  getPagedData(): getPurchasesDto[] {
    const start = this.pageIndex * this.pageSize;
    const end = start + this.pageSize;
    let purchasesPage = this.filteredPurchases.slice(start, end);
    if (purchasesPage.length < this.pageSize) {
      const emptyCount = this.pageSize - purchasesPage.length;
      const emptyPurchases = Array.from({ length: emptyCount }, () => ({} as getPurchasesDto));
      purchasesPage = purchasesPage.concat(emptyPurchases);
    }
    return purchasesPage;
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

  isCancelled(purchase: getPurchasesDto): boolean {
    return String(purchase.Estado ?? '').toLowerCase() === 'cancelada';
  }

  isDraft(purchase: getPurchasesDto): boolean {
    return String(purchase.Estado ?? '').toLowerCase() === 'borrador';
  }

  // El borrador se muestra como pendiente.
  getEstado(purchase: getPurchasesDto): string {
    return this.isDraft(purchase) ? 'Pendiente' : purchase.Estado;
  }

  continueDraft(IDCompra: number): void {
    this.router.navigate(['administrador/almacen/borradorcompra', IDCompra]);
  }

  navigateToAddNew(): void {
    this.router.navigate(['administrador/almacen/crearcompra']);
  }

  viewPurchase(IDCompra: number): void {
    this.dialog.open(Viewpurchases, {
      width: '1000px',
      maxWidth: '90vw',
      panelClass: 'dialog-wide',
      data: IDCompra
    })
  }

  cancelPurchase(IDCompra: number): void {
    const dialogRef = this.dialog.open(ConfirmDeleteComponent, {
      width: '30%',
      data: CANCEL_DIALOG_COMPRA,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.errorMessage = '';
        this.service.cancelPurchase(IDCompra).subscribe({
          next: () => this.getAllPurchases(),
          error: err => {
            this.errorMessage = err?.error?.message ?? 'No se pudo cancelar la compra';
            this.changeDetectorRef.markForCheck();
          }
        });
      }
    });
  }

  deletePurchase(IDCompra: number): void {
    const dialogRef = this.dialog.open(ConfirmDeleteComponent, {
      width: '30%',
      data: DELETE_DIALOG_COMPRA,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.errorMessage = '';
        this.service.deletePurchase(IDCompra).subscribe({
          next: () => this.getAllPurchases(),
          error: err => {
            this.errorMessage = err?.error?.message ?? 'No se pudo eliminar la compra';
            this.changeDetectorRef.markForCheck();
          }
        });
      }
    });
  }

  exportToExcel(): void {
    if (this.filteredPurchases.length === 0) {
      return;
    }

    const toNumber = (value: unknown): number =>
      Number(String(value ?? '').replace(/[^0-9.-]/g, '')) || 0;

    const purchasesData = this.filteredPurchases.map(purchase => ({
      Fecha: purchase.FechaRegistro ?? '',
      Serie: purchase.Serie ?? '',
      Folio: purchase.Folio ?? '',
      'Razón social': purchase.proveedor?.Nombre ?? '',
      Concepto: purchase.Concepto ?? '',
      TotalProductos: Math.round(toNumber(purchase.TotalProductos)),
      Subtotal: toNumber(purchase.Subtotal),
      Descuentos: toNumber(purchase.Descuentos),
      Impuestos: toNumber(purchase.Impuestos),
      Total: toNumber(purchase.Total),
      Estado: this.getEstado(purchase) ?? ''
    }));

    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([
      ['SISTEMA CREDIHOGAR'],
      ['REPORTE DE COMPRAS'],
      ['Listado general de compras registradas'],
      [`Fecha de generación: ${new Date().toLocaleDateString('es-MX')}`],
      [],
      Object.keys(purchasesData[0])
    ]);

    // Agregar los registros a partir de la fila 7.
    XLSX.utils.sheet_add_json(worksheet, purchasesData, {
      origin: 'A7',
      skipHeader: true
    });

    // Combinar celdas del encabezado.
    worksheet['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 10 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 10 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 10 } },
      { s: { r: 3, c: 0 }, e: { r: 3, c: 10 } }
    ];

    // Ancho de columnas.
    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 50 },
      { wch: 12 },
      { wch: 14 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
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

    if (worksheet['A2']) {
      worksheet['A2'].s = titleStyle;
    }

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

    for (let col = 0; col < 11; col++) {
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

    // Columnas: 6 = TotalProductos (entero), 7..10 = Subtotal, Descuentos, Impuestos, Total (moneda)
    const moneyCols: number[] = Array.of(7, 8, 9, 10);

    for (let row = 6; row < purchasesData.length + 6; row++) {
      for (let col = 0; col < 12; col++) {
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

      // Columna 6 (G): TotalProductos como entero sin signo de pesos.
      const qtyCell = XLSX.utils.encode_cell({ r: row, c: 6 });
      if (worksheet[qtyCell]) {
        worksheet[qtyCell].z = '#,##0';
        worksheet[qtyCell].s = {
          ...worksheet[qtyCell].s,
          alignment: {
            vertical: 'center',
            horizontal: 'right'
          }
        };
      }

      // Columnas 7 a 10 (H a K): formato moneda MXN y sumables en Excel.
      for (const col of moneyCols) {
        const moneyCell = XLSX.utils.encode_cell({ r: row, c: col });
        if (worksheet[moneyCell]) {
          worksheet[moneyCell].z = '$#,##0.00';
          worksheet[moneyCell].s = {
            ...worksheet[moneyCell].s,
            alignment: {
              vertical: 'center',
              horizontal: 'right'
            }
          };
        }
      }
    }

    // Filtro automático sobre las 12 columnas (A a L).
    worksheet['!autofilter'] = {
      ref: `A6:K${purchasesData.length + 6}`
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
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Compras');

    // Nombre del archivo.
    const fecha = new Date();
    const fechaArchivo = [
      fecha.getFullYear(),
      String(fecha.getMonth() + 1).padStart(2, '0'),
      String(fecha.getDate()).padStart(2, '0')
    ].join('-');

    XLSX.writeFile(workbook, `Compras_${fechaArchivo}.xlsx`);
  }
}
