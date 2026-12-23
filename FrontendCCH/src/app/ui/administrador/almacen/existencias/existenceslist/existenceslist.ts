
import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { SafeHtmlPipe } from '../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { ExistenciaDto } from '../../../../../core/models/existences';
import { EmpresaSelect } from '../../../../../core/models/catalogs';
import { chevronLeftIcon, chevronRightIcon, eyeIcon } from '../../../../../core/shared/shared/constants/icons.constants';
import { MatDialog } from '@angular/material/dialog';
import { ExistencesService } from '../../../../../core/services/existence.service';
import * as XLSX from 'xlsx-js-style';
import { Viewexistence } from '../viewexistence/viewexistence';

@Component({
  selector: 'app-existenceslist',
  imports: [FormsModule, CommonModule, NgSelectModule, SafeHtmlPipe],
  templateUrl: './existenceslist.html',
  styleUrl: './existenceslist.scss',
})
export class Existenceslist implements OnInit {

  existences: ExistenciaDto[] = [];
  filteredExistences: ExistenciaDto[] = [];

  pageIndex: number = 0;
  pageSize: number = 15;
  existenceCount: number = 0;
  numberOfPages: number = 0;

  searchTerm: string = '';
  companies: EmpresaSelect[] = [];
  branches: { IDSucursal: number; Nombre: string }[] = [];
  selectedCompanyId: number | null = null;
  selectedBranchId: number | null = null;
  isresult: boolean = true;
  isloading: boolean = true;

  paginationIcons = {
    left: chevronLeftIcon,
    right: chevronRightIcon
  };

  actionIcons = [eyeIcon];

  constructor(
    private service: ExistencesService,
    private changeDetectorRef: ChangeDetectorRef,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.getAllExistences();
  }

  getAllExistences(): void {
    this.isloading = true;

    this.service.getAllExistences().subscribe({
      next: response => {
        const existencesData: ExistenciaDto[] =
          Array.isArray(response.data) ? response.data : [];

        this.existences = [...existencesData].sort(
          (existenceA: ExistenciaDto, existenceB: ExistenciaDto) => {
            return existenceA.IDExistencia - existenceB.IDExistencia;
          }
        );

        this.loadCompanies();
        this.loadBranches();
        this.isresult = this.existences.length > 0;
        this.isloading = false;

        this.filterExistences(this.searchTerm);
        this.changeDetectorRef.markForCheck();
      },

      error: error => {
        this.existences = [];
        this.filteredExistences = [];
        this.pageIndex = 0;
        this.existenceCount = 0;
        this.numberOfPages = 0;
        this.isresult = false;
        this.isloading = false;

        this.changeDetectorRef.markForCheck();
      }
    });
  }

  loadCompanies(): void {
    const companiesMap = new Map<number, EmpresaSelect>();
    this.existences.forEach(existence => {
      const empresa = existence.almacen?.empresa;
      if (empresa) {
        companiesMap.set(empresa.IDEmpresa, empresa);
      }
    });

    this.companies = [...companiesMap.values()].sort((companyA, companyB) =>
      companyA.Nombre.localeCompare(companyB.Nombre)
    );

    if (this.selectedCompanyId !== null && !companiesMap.has(this.selectedCompanyId)) {
      this.selectedCompanyId = null;
    }
  }

  // Obtiene las sucursales con existencias. Si hay una empresa seleccionada,
  // solo muestra las sucursales donde esa empresa tiene existencias.
  loadBranches(): void {
    const branchesMap = new Map<number, { IDSucursal: number; Nombre: string }>();
    this.existences.forEach(existence => {
      const sucursal = existence.almacen?.sucursal;
      const matchesCompany = this.selectedCompanyId === null
        || existence.almacen?.empresa?.IDEmpresa === this.selectedCompanyId;

      if (sucursal?.IDSucursal && matchesCompany) {
        branchesMap.set(sucursal.IDSucursal, { IDSucursal: sucursal.IDSucursal, Nombre: sucursal.Nombre });
      }
    });

    this.branches = [...branchesMap.values()].sort((branchA, branchB) =>
      branchA.Nombre.localeCompare(branchB.Nombre)
    );

    if (this.selectedBranchId !== null && !branchesMap.has(this.selectedBranchId)) {
      this.selectedBranchId = null;
    }
  }

  updatePagination(): void {
    this.existenceCount = this.filteredExistences.length;

    this.numberOfPages = this.existenceCount > 0
      ? Math.ceil(this.existenceCount / this.pageSize)
      : 0;

    if (this.numberOfPages === 0) {
      this.pageIndex = 0;
    }
  }

  filterExistences(term: string): void {
    const normalizedTerm = term.trim().toLowerCase();

    this.filteredExistences = this.existences.filter(existence => {
      if (this.selectedCompanyId !== null && existence.almacen?.empresa?.IDEmpresa !== this.selectedCompanyId) {
        return false;
      }

      if (this.selectedBranchId !== null && existence.almacen?.sucursal?.IDSucursal !== this.selectedBranchId) {
        return false;
      }

      if (!normalizedTerm) {
        return true;
      }

      const existenceValues = [
        existence.IDExistencia,
        existence.almacen?.empresa?.Nombre,
        existence.almacen?.sucursal?.Nombre,
        existence.almacen?.Codigo,
        existence.almacen?.Nombre,
        existence.producto?.Codigo,
        existence.producto?.Nombre,
        existence.producto?.unidad_medida?.Nombre,
        existence.Existencia
      ];

      return existenceValues.some(value => {
        return String(value ?? '').toLowerCase().includes(normalizedTerm);
      });
    });

    this.pageIndex = 0;
    this.updatePagination();
  }

  onSearch(): void {
    this.filterExistences(this.searchTerm);
  }

  onInputChange(): void {
    if (!this.searchTerm.trim()) {
      this.filterExistences('');
    }
  }

  onCompanyChange(): void {
    this.selectedCompanyId = this.selectedCompanyId ?? null;
    this.loadBranches();
    this.filterExistences(this.searchTerm);
  }

  onBranchChange(): void {
    this.selectedBranchId = this.selectedBranchId ?? null;
    this.filterExistences(this.searchTerm);
  }

  getPagedData(): ExistenciaDto[] {
    const start = this.pageIndex * this.pageSize;
    const end = start + this.pageSize;

    let existencesPage = this.filteredExistences.slice(start, end);

    if (existencesPage.length < this.pageSize) {
      const emptyExistencesCount = this.pageSize - existencesPage.length;

      const emptyExistences = Array.from(
        { length: emptyExistencesCount },
        () => ({} as ExistenciaDto)
      );

      existencesPage = existencesPage.concat(emptyExistences);
    }

    return existencesPage;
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

  viewExistence(IDExistencia: number): void{
    this.dialog.open(Viewexistence, {
      width: '480px',
      maxWidth: '90vw',
      panelClass: 'dialog-wide',
      data: IDExistencia
    })
  }



  exportToExcel(): void {
    if (this.filteredExistences.length === 0) {
      return;
    }

    const existencesData = this.filteredExistences.map(existence => ({
      Empresa: existence.almacen?.empresa?.Nombre ?? '',
      Sucursal: existence.almacen?.sucursal?.Nombre ?? '',
      Almacén: existence.almacen?.Nombre ?? '',
      'Código producto': existence.producto?.Codigo ?? '',
      'Nombre producto': existence.producto?.Nombre ?? '',
      Unidad: existence.producto?.unidad_medida?.Nombre ?? '',
      Cantidad: existence.Existencia
    }));

    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([
      ['SISTEMA CREDIHOGAR'],
      ['REPORTE DE EXISTENCIAS'],
      ['Inventario por empresa, sucursal y almacén'],
      [`Fecha de generación: ${new Date().toLocaleDateString('es-MX')}`],
      [],
      Object.keys(existencesData[0])
    ]);

    // Agregar los registros a partir de la fila 7.
    // La fila 6 contiene los encabezados.
    XLSX.utils.sheet_add_json(worksheet, existencesData, {
      origin: 'A7',
      skipHeader: true
    });

    // Combinar celdas del encabezado
    worksheet['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 6 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 6 } },
      { s: { r: 3, c: 0 }, e: { r: 3, c: 6 } }
    ];

    // Ancho de columnas
    worksheet['!cols'] = [
      { wch: 35 },
      { wch: 15 },
      { wch: 35 },
      { wch: 20 },
      { wch: 50 },
      { wch: 15 },
      { wch: 15 }
    ];

    // Estilo general del encabezado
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

    // Estilo del título principal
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

    // Estilo del subtítulo
    if (worksheet['A2']) {
      worksheet['A2'].s = titleStyle;
    }

    // Estilo de descripción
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

    // Estilo de fecha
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

    // Estilo de encabezados de tabla
    const headerRow = 5;

    for (let col = 0; col < 7; col++) {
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

    // Estilo de los registros
    const borderStyle = {
      top: { style: 'thin', color: { rgb: 'D9D9D9' } },
      bottom: { style: 'thin', color: { rgb: 'D9D9D9' } },
      left: { style: 'thin', color: { rgb: 'D9D9D9' } },
      right: { style: 'thin', color: { rgb: 'D9D9D9' } }
    };

    // Los datos comienzan en la fila 7 (índice 6)
    for (let row = 6; row < existencesData.length + 6; row++) {
      for (let col = 0; col < 8; col++) {
        const cellAddress = XLSX.utils.encode_cell({
          r: row,
          c: col
        });

        if (worksheet[cellAddress]) {
          worksheet[cellAddress].s = {
            alignment: {
              vertical: 'center',
              horizontal:'left'
            },
            border: borderStyle
          };
        }
      }

      // Formato numérico para cantidad
      const quantityCell = XLSX.utils.encode_cell({
        r: row,
        c: 7
      });

      if (worksheet[quantityCell]) {
        worksheet[quantityCell].z = '#,##0.00';
      }
    }

    // Filtro automático sobre encabezados y registros
    worksheet['!autofilter'] = {
      ref: `A6:G${existencesData.length + 6}`
    };

    // Altura de filas
    worksheet['!rows'] = [
      { hpt: 25 },
      { hpt: 22 },
      { hpt: 20 },
      { hpt: 18 },
      { hpt: 8 },
      { hpt: 30 }
    ];

    // Crear libro
    const workbook: XLSX.WorkBook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      'Existencias'
    );

    // Nombre del archivo
    const fecha = new Date();
    const fechaArchivo = [
      fecha.getFullYear(),
      String(fecha.getMonth() + 1).padStart(2, '0'),
      String(fecha.getDate()).padStart(2, '0')
    ].join('-');

    XLSX.writeFile(
      workbook,
      `Existencias_${fechaArchivo}.xlsx`
    );
  }
}
