import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { ActionButtonComponent } from '../../../../generic components/actionButton/actionButton.component';
import { SafeHtmlPipe } from '../../../../../core/shared/shared/pipes/safeHtml.pipe';
import { getInventoryMovementDto } from '../../../../../core/models/inventorymovements';
import { cancelIcon, chevronLeftIcon, eyeIcon, trashIcon } from '../../../../../core/shared/shared/constants/icons.constants';
import { InventoryMovementsService } from '../../../../../core/services/inventorymovements.service';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { ConfirmDeleteComponent } from '../../../../dialog/confirm-delete/confirm-delete.component';
import { CANCEL_DIALOG_MOVIMIENTOINVENTARIO, DELETE_DIALOG_MOVIMIENTOINVENTARIO } from '../../../../../core/models/dialog';
import { Viewtransfer } from '../../traspasos/viewtransfer/viewtransfer';
import { Viewinventorymovement } from '../viewinventorymovement/viewinventorymovement';

@Component({
  selector: 'app-inventorymovementslist',
  imports: [FormsModule, CommonModule, ActionButtonComponent, SafeHtmlPipe],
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
  isresult: boolean = true;
  isloading: boolean = true;
  errorMessage: string = '';
  paginationIcons = {left: chevronLeftIcon, right: chevronLeftIcon};
  actionIcons= [eyeIcon, trashIcon, cancelIcon];

  constructor(private router: Router, private service: InventoryMovementsService, private ChangeDetectorRef: ChangeDetectorRef, private dialog: MatDialog){}

  ngOnInit(): void {
    this.getAllMovements();
  }

  getAllMovements():void{
    this.isloading = true;

    this.service.getMovements().subscribe({
      next: response => {
        this.movements = Array.isArray(response.data) ? [...response.data] : [];
        this.filteredMovements = [...this.movements];
        this.pageIndex = 0;
        this.isresult = this.movements.length > 0;
        this.isloading = false;
        this.updatePagination();
        this.ChangeDetectorRef.markForCheck();
      },
      error: () => {
        this.movements = [];
        this.filteredMovements = [],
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

  updatePagination(): void{
    this.movementsCount = this.filteredMovements.length;
    this.numberOfPages = this.movementsCount > 0 ? Math.ceil(this.movementsCount / this.pageSize): 0;
    if (this.numberOfPages === 0){
      this.pageIndex = 0;
    }
  }

  filterMovements(term: string): void {
    const normalizedTerm = term.trim().toLowerCase();
    if(!normalizedTerm){
      this.filteredMovements = [...this.movements];
      this.pageIndex = 0;
      this.updatePagination();
      return;
    }
    this.filteredMovements = this.movements.filter(movement => {
      const movementValues = [
        movement.Serie,
        movement.Folio
      ];
      return movementValues.some(value => String(value ?? '').toLowerCase().includes(normalizedTerm));
    });

    this.pageIndex = 0;
    this.updatePagination();
  }

  onSearch(): void{
    this.filterMovements(this.searchTerm);
  }

  onInputChange():void{
    if(!this.searchTerm.trim()){
      this.filteredMovements = [...this.movements];
      this.pageIndex = 0;
      this.updatePagination();
    }
  }

  getPagedData(): getInventoryMovementDto[]{
    const start = this.pageIndex * this.pageSize;
    const end = start+ this.pageSize;
    let movementsPage = this.filteredMovements.slice(start, end);
    if (movementsPage.length < this.pageSize - this.pageSize){
      const emptyCount = this.pageSize - movementsPage.length;
      const emptyMovements = Array.from({length: emptyCount}, () => ({} as getInventoryMovementDto));
    }
    return movementsPage;
  }

  nextPage(): void{
    if (this.pageIndex < this.numberOfPages -1){
      this.pageIndex++;
    }
  }

  previousPage(): void {
    if (this.pageIndex > 0){
      this.pageIndex--;
    }
  }

  isCancelled(movement: getInventoryMovementDto): boolean {
    return String(movement.Estado ?? '').toLowerCase() === 'cancelado';
  }

  navigateToAddNew(): void{
    this.router.navigate(['administrador/almacen/crearmovimiento']);
  }

  cancelMovement(IDMovementInventory: number): void {
    const dialogRef = this.dialog.open(ConfirmDeleteComponent, {
      width: '30%',
      data: CANCEL_DIALOG_MOVIMIENTOINVENTARIO,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if(result){
        this.errorMessage = '';
        this.service.cancelMovement(IDMovementInventory).subscribe({
          next: () => this.getAllMovements(),
          error:err => {
            this.errorMessage = err?.error.message ?? 'No se pudo cancelar el movimiento de inventario';
            this.ChangeDetectorRef.markForCheck();
          }
        });
        }
      });
    }

  viewMovement(IDMovimientoInventario: number): void{
    this.dialog.open(Viewinventorymovement,{
      width: '480px',
      maxWidth: '90vw',
      panelClass: 'dialog-wide',
      data: IDMovimientoInventario
    })

  }

  deleteMovement(IDMovementInventory: number): void {
    const dialogRef = this.dialog.open(ConfirmDeleteComponent, {
      width: '30%',
      data: DELETE_DIALOG_MOVIMIENTOINVENTARIO,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if(result){
        this.errorMessage = '';
        this.service.deleteMovement(IDMovementInventory).subscribe({
          next: () => this.getAllMovements(),
          error: err => {
            this.errorMessage = err?.error?.message ?? 'No se pudo eliminar el movimiento de inventario';
          }
        });
      }
    });
  }
    



}
