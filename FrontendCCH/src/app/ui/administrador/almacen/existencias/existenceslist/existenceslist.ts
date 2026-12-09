
import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeHtmlPipe } from '../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { ExistenciaDto } from '../../../../../core/models/existences';
import { chevronLeftIcon, chevronRightIcon, eyeIcon } from '../../../../../core/shared/shared/constants/icons.constants';
import { MatDialog } from '@angular/material/dialog';
import { ExistencesService } from '../../../../../core/services/existence.service';


@Component({
  selector: 'app-existenceslist',
  imports: [FormsModule, CommonModule, SafeHtmlPipe],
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

        this.filteredExistences = [...this.existences];
        this.pageIndex = 0;
        this.isresult = this.existences.length > 0;
        this.isloading = false;

        this.updatePagination();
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

    if (!normalizedTerm) {
      this.filteredExistences = [...this.existences];
      this.pageIndex = 0;
      this.updatePagination();
      return;
    }

    this.filteredExistences = this.existences.filter(existence => {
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
      this.filteredExistences = [...this.existences];
      this.pageIndex = 0;
      this.updatePagination();
    }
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

/*   viewExistence(IDExistencia: number): void {
    this.dialog.open(Viewexistencia, {
      width: '1000px',
      height: '950px',
      data: IDExistencia
    });
  } */
}
