import { cancelIcon, chevronLeftIcon, chevronRightIcon, eyeIcon, trashIcon, messages } from './../../../../../core/shared/shared/constants/icons.constants';
import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActionButtonComponent } from '../../../../generic components/actionButton/actionButton.component';
import { SafeHtmlPipe } from '../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { getTransfersdto } from '../../../../../core/models/transfers';
import { TransfersService } from '../../../../../core/services/transfers.service';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { CANCEL_DIALOG_TRASPASO, DELETE_DIALOG_TRASPASO } from '../../../../../core/models/dialog';
import { ConfirmDeleteComponent } from '../../../../dialog/confirm-delete/confirm-delete.component';
import { Viewtransfer } from '../viewtransfer/viewtransfer';
import * as XLSX from 'xlsx-js-style';
import { NgSelectModule } from '@ng-select/ng-select';
import { EmpresaSelect } from '../../../../../core/models/catalogs';

@Component({
  selector: 'app-transferslist',
  imports: [FormsModule, CommonModule, ActionButtonComponent, SafeHtmlPipe, NgSelectModule],
  templateUrl: './transferslist.html',
  styleUrl: './transferslist.scss',
})
export class Transferslist implements OnInit {
  transfers: getTransfersdto[] = [];
  filteredTransfers: getTransfersdto[] = [];
  pageIndex: number = 0;
  pageSize: number = 15;
  transferCount: number = 0;
  numberOfPages:number = 0;
  searchTerm: string = '';
  companies: EmpresaSelect[] = [];
  selectedCompanyId: number | null = null;
  isresult: boolean = true;
  isloading: boolean = true;
  errorMessage: string = '';
  paginationIcons = {left: chevronLeftIcon, right: chevronRightIcon };
  actionsIcons= [eyeIcon, trashIcon, cancelIcon];

  constructor(
    private router: Router,
    private service: TransfersService,
    private ChangeDetectorRef: ChangeDetectorRef,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void{
    this.getAllTransfers();
  }

getAllTransfers(): void {
  this.isloading = true;

  this.service.getTransfers().subscribe({
    next: response => {
    this.transfers = Array.isArray(response.data) ? [...response.data] : [];
    this.loadCompanies();
    this.isresult = this.transfers.length > 0;
    this.isloading = false;
    this.filterTransfers(this.searchTerm);
    this.ChangeDetectorRef.markForCheck();
    },
    error: () => {
      this.transfers = [];
      this.filteredTransfers = [];
      this.pageIndex = 0;
      this.transferCount = 0;
      this.numberOfPages = 0;
      this.isresult = false;
      this.isloading = false;
      this.errorMessage = 'No se pudieron obtener los traspasos';
      this.ChangeDetectorRef.markForCheck();
    }
  });
}

  updatePagination(): void{
    this.transferCount = this.filteredTransfers.length;
    this.numberOfPages = this.transferCount > 0 ? Math.ceil(this.transferCount / this.pageSize) : 0;
    if (this.numberOfPages === 0){
      this.pageIndex = 0;
    }
  }

  filterTransfers(term: string): void {
    const normalizedTerm = term.trim().toLowerCase();

    this.filteredTransfers = this.transfers.filter(transfer => {
      if (this.selectedCompanyId !== null && transfer.empresa?.IDEmpresa !== this.selectedCompanyId) {
        return false;
      }

      if (!normalizedTerm) {
        return true;
      }

      const transferValues = [
        transfer.Serie,
        transfer.Folio,
        transfer.empresa?.Nombre,
        transfer.Empresa?.Nombre,
        transfer.almacen_origen?.Nombre,
        transfer.almacen_destino?.Nombre,
        transfer.Concepto,
        transfer.FechaRegistro,
        transfer.Estado
      ];

      return transferValues.some(value =>
        String(value ?? '').toLowerCase().includes(normalizedTerm)
      );
    });

    this.pageIndex = 0;
    this.updatePagination();
  }

  onSearch(): void {
    this.filterTransfers(this.searchTerm);
  }

  onInputChange(): void {
    if (!this.searchTerm.trim()) {
      this.filterTransfers('');
    }
  }

  onCompanyChange(): void {
    this.selectedCompanyId = this.selectedCompanyId ?? null;
    this.filterTransfers(this.searchTerm);
  }
  getPagedData(): getTransfersdto[] {
    const start = this.pageIndex * this.pageSize;
    const end = start + this.pageSize;
    let transfersPage = this.filteredTransfers.slice(start, end);
    if (transfersPage.length < this.pageSize){
      const emptyCount = this.pageSize - transfersPage.length;
      const emptyTransfers = Array.from({length: emptyCount}, () => ({} as getTransfersdto));
    }
    return transfersPage;
  }

  nextPage(): void {
    if (this.pageIndex < this.numberOfPages -1){
      this.pageIndex++;
    }
  }


  loadCompanies(): void {
    const companiesMap = new Map<number, EmpresaSelect>();
    this.transfers.forEach(transfer => {
      if (transfer.empresa) {
        companiesMap.set(transfer.empresa.IDEmpresa, transfer.empresa);
      }
    });

    this.companies = [...companiesMap.values()].sort((companyA, companyB) =>
      companyA.Nombre.localeCompare(companyB.Nombre)
    );

    if (this.selectedCompanyId !== null && !companiesMap.has(this.selectedCompanyId)) {
      this.selectedCompanyId = null;
    }
  }

  previousPage(): void {
    if (this.pageIndex > 0){
      this.pageIndex--;
    }
  }

  isCancelled(transfer: getTransfersdto): boolean {
    return String(transfer.Estado ?? '').toLowerCase() === 'cancelado';
  }

  navigateToAddNew(): void{
    this.router.navigate(['administrador/almacen/creartraspaso']);
  }

    cancelTransfer(IDTraspaso: number): void{
    const dialogRef = this.dialog.open(ConfirmDeleteComponent, {
      width: '30%',
      data: CANCEL_DIALOG_TRASPASO,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.errorMessage = '';
        this.service.cancelTransfer(IDTraspaso).subscribe({
          next: () => this.getAllTransfers(),
          error: err => {
            this.errorMessage = err?.error.message ?? 'No se pudo cancelar el traspaso';
            this.ChangeDetectorRef.markForCheck();
          }
        });
      }
    });
  }

  viewTransfer(IDTraspaso: number): void {
    this.dialog.open(Viewtransfer, {
        width: '480px',
        maxWidth: '90vw',
        panelClass: 'dialog-wide',
        data: IDTraspaso
      })
  }

  deletePurchase(IDTraspaso: number): void{
    const dialogRef = this.dialog.open(ConfirmDeleteComponent, {
      width: '30%',
      data: DELETE_DIALOG_TRASPASO,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if(result) {
        this.errorMessage = '';
        this.service.deleteTransfer(IDTraspaso).subscribe({
          next: () => this.getAllTransfers(),
          error: err => {
            this.errorMessage = err?.error?.message ?? 'No se pudo eliminar el trapaso';
            this.ChangeDetectorRef.markForCheck();
          }
        });
      }
    });
  }

  exportToExcel(): void {
  if (this.filteredTransfers.length === 0) {
    return;
  }

  const transfersData = this.filteredTransfers.map(transfer => ({
    Fecha: transfer.FechaRegistro
      ? new Date(transfer.FechaRegistro).toLocaleDateString('es-MX', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          timeZone: 'UTC'
        })
      : '',
    Serie: transfer.Serie ?? '',
    Folio: transfer.Folio ?? '',
    Empresa: transfer.empresa?.Nombre ?? transfer.Empresa?.Nombre ?? '',
    'Almacén origen': transfer.almacen_origen?.Nombre ?? '',
    'Almacén destino': transfer.almacen_destino?.Nombre ?? '',
    Concepto: transfer.Concepto ?? '',
    Estado: transfer.Estado ?? ''
  }));

  const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([
    ['SISTEMA CREDIHOGAR'],
    ['REPORTE DE TRASPASOS'],
    ['Listado general de traspasos registrados'],
    [`Fecha de generación: ${new Date().toLocaleDateString('es-MX')}`],
    [],
    Object.keys(transfersData[0])
  ]);

  // Agregar los registros a partir de la fila 7.
  XLSX.utils.sheet_add_json(worksheet, transfersData, {
    origin: 'A7',
    skipHeader: true
  });

  // Combinar celdas del encabezado (10 columnas: índice 0 a 9).
  worksheet['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 7 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 7 } }
  ];

  // Ancho de columnas (10 columnas).
  worksheet['!cols'] = [
    { wch: 14 }, // Fecha
    { wch: 12 }, // Serie
    { wch: 12 }, // Folio
    { wch: 30 }, // Empresa
    { wch: 35 }, // Almacén origen
    { wch: 35 }, // Almacén destino
    { wch: 20 }, // Concepto
    { wch: 18 }  // Estado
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

  // Estilo de encabezados de tabla (10 columnas: 0 a 9).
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

  for (let row = 6; row < transfersData.length + 6; row++) {
    for (let col = 0; col < 10; col++) {
      const cellAddress = XLSX.utils.encode_cell({
        r: row,
        c: col
      });

      if (worksheet[cellAddress]) {
        worksheet[cellAddress].s = {
          alignment: {
            vertical: 'center',
            horizontal: 'left',
            wrapText: true
          },
          border: borderStyle
        };
      }
    }
  }

  // Filtro automático sobre encabezados y registros (A6:J).
  worksheet['!autofilter'] = {
    ref: `A6:H${transfersData.length + 6}`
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
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Traspasos');

  // Nombre del archivo.
  const fecha = new Date();
  const fechaArchivo = [
    fecha.getFullYear(),
    String(fecha.getMonth() + 1).padStart(2, '0'),
    String(fecha.getDate()).padStart(2, '0')
  ].join('-');

  XLSX.writeFile(workbook, `Traspasos_${fechaArchivo}.xlsx`);
}
}
