import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { ActionButtonComponent } from '../../../../generic components/actionButton/actionButton.component';
import { SafeHtmlPipe } from '../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { EmpresaSelect, getWarehouseDto, getWarehousesDto } from '../../../../../core/models/catalogs';
import { chevronLeftIcon, chevronRightIcon, editIcon, eyeIcon, trashIcon } from '../../../../../core/shared/shared/constants/icons.constants';
import { CatalogsService } from '../../../../../core/services/catalogs.service';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { Viewwarehouse } from '../viewwarehouse/viewwarehouse';
import { ConfirmDeleteComponent } from '../../../../dialog/confirm-delete/confirm-delete.component';
import { DELETE_DIALOG_ALMACEN } from '../../../../../core/models/dialog';

@Component({
  selector: 'app-warehouseslist',
  standalone: true,
  imports: [CommonModule, FormsModule, NgSelectModule, ActionButtonComponent, SafeHtmlPipe],
  templateUrl: './warehouseslist.html',
  styleUrl: './warehouseslist.scss',
})
export class Warehouseslist implements OnInit{
  warehouses: getWarehousesDto[] = [];
  filteredWarehouses: getWarehousesDto[] = [];
  pageIndex: number = 0;
  pageSize: number = 15;
  warehouseCount: number = 0;
  numberOfPages: number = 0;
  searchTerm: string = '';
  companies: EmpresaSelect[] = [];
  selectedCompanyId: number | null = null;
  isresult: boolean = true;
  isloading: boolean = true;
  paginationIcons = {left: chevronLeftIcon, right: chevronRightIcon};
  actionIcons = [eyeIcon, editIcon, trashIcon];

  constructor(private router: Router, private service: CatalogsService, private changeDetectorRef: ChangeDetectorRef, private dialog: MatDialog){}

  ngOnInit(): void {
    this.getAllWarehouses();
  }

  getAllWarehouses(): void{
    this.isloading = true;
    this.service.getWarehouses().subscribe({
      next: response => {
        const warehousesData: getWarehouseDto[] = Array.isArray(response.data) ? response.data: [];
        this.warehouses = [...warehousesData].sort(
          (warehouseA: getWarehouseDto, warehouseB: getWarehouseDto) => {
            const codigoA = String(warehouseA.Codigo ?? '');
            const codigoB = String(warehouseB.Codigo ?? '');
            return codigoA.localeCompare(codigoB, undefined, {numeric: true, sensitivity: 'base'}
          );
          });

          this.loadCompanies();
          this.isresult = this.warehouses.length > 0;
          this.isloading = false;
          this.filterWarehouses(this.searchTerm);
          this.changeDetectorRef.markForCheck();
      },

      error: error => {
        this.warehouses = [];
        this.filteredWarehouses = [];
        this.pageIndex = 0;
        this.warehouseCount = 0;
        this.numberOfPages = 0;
        this.isresult = false;
        this.isloading = false;
        this.changeDetectorRef.markForCheck();
      }
    });
  }

  loadCompanies(): void{
    const companiesMap = new Map<number, EmpresaSelect>();
    this.warehouses.forEach(warehouse => {
      if(warehouse.empresa?.IDEmpresa){
        companiesMap.set(warehouse.empresa.IDEmpresa, warehouse.empresa);
      }
    });

    this.companies = [...companiesMap.values()].sort((companyA, companyB) =>
      companyA.Nombre.localeCompare(companyB.Nombre)
    );

    if(this.selectedCompanyId !== null && !companiesMap.has(this.selectedCompanyId)){
      this.selectedCompanyId = null;
    }
  }

  updatePagination():void {
    this.warehouseCount = this.filteredWarehouses.length;
    this.numberOfPages = this.warehouseCount > 0 ?
      Math.ceil(this.warehouseCount / this.pageSize): 0;
    if(this.numberOfPages ===0){
      this.pageIndex = 0;
    }
  }

  filterWarehouses(term: string): void{
    const normalizedTerm = term.trim().toLowerCase();
    this.filteredWarehouses = this.warehouses.filter(warehouse => {
      if(this.selectedCompanyId !== null && warehouse.empresa?.IDEmpresa !== this.selectedCompanyId){
        return false;
      }

      if(!normalizedTerm){
        return true;
      }

      const warehouseValues = [
        warehouse.Codigo,
        warehouse.Nombre,
        warehouse.FechaRegistro,
        warehouse.sucursal.Nombre
      ];
      return warehouseValues.some(value => {
        return String(value ?? '').toLowerCase().includes(normalizedTerm);
      });
    });

    this.pageIndex = 0;
    this.updatePagination();
  }

  onSearch(): void{
    this.filterWarehouses(this.searchTerm);
  }

  onInputChange(): void{
    if(!this.searchTerm.trim()){
      this.filterWarehouses('');
    }
  }

  onCompanyChange(): void{
    this.selectedCompanyId = this.selectedCompanyId ?? null;
    this.filterWarehouses(this.searchTerm);
  }

  getPagedData(): getWarehousesDto[]{
    const start = this.pageIndex * this.pageSize;
    const end = start + this.pageSize;
    let warehousesPage = this.filteredWarehouses.slice(start, end);
    if(warehousesPage.length < this.pageSize){
      const emptyWarehousesCount = this.pageSize - warehousesPage.length;
      const emptyWarehouses = Array.from({length: emptyWarehousesCount}, () => ({} as getWarehousesDto));
      warehousesPage = warehousesPage.concat(emptyWarehouses);
    }
    return warehousesPage;
  }

  nextPage(): void{
    if(this.pageIndex < this.numberOfPages - 1){
      this.pageIndex++;
    }
  }

    previousPage():void{
    if (this.pageIndex > 0){
      this.pageIndex--;
    }
  }

  navigateToAddNew(): void{
    this.router.navigate(['administrador/catalogs/crearalmacen']);
  }

  viewWarehouse(IDWarehouse: number): void{
    this.dialog.open(Viewwarehouse, {
      width:'1600px',
      height: '1100',
      data: IDWarehouse
    });
  }

  editWarehouse(IDWarehouse: number): void{
    this.router.navigate(['/administrador/editaralmacen', IDWarehouse])
  }

  deleteWarehouse(IDWarehouse: number): void{
    const dialogRef = this.dialog.open(ConfirmDeleteComponent, {
      width: '30%',
      data: DELETE_DIALOG_ALMACEN,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result=>{
      if(result){
        this.service.deleteWarehouse(IDWarehouse).subscribe({
          next:()=>{
            this.getAllWarehouses();
          },
          error:() => {}
        });
      }
    });
  }
}
