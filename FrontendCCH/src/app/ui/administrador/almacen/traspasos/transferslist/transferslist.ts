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

@Component({
  selector: 'app-transferslist',
  imports: [FormsModule, CommonModule, ActionButtonComponent, SafeHtmlPipe],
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
      this.filteredTransfers = [...this.transfers];
      this.pageIndex = 0;
      this.isresult = this.transfers.length > 0;
      this.isloading = false;
      this.updatePagination();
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
    if (!normalizedTerm) {
      this.filteredTransfers = [...this.transfers];
      this.pageIndex = 0;
      this.updatePagination();
      return;
    }
    this.filteredTransfers = this.transfers.filter(transfer => {
      const transferValues = [
        transfer.Serie,
        transfer.Folio,
      ];
      return transferValues.some(value => String(value ?? '').toLowerCase().includes(normalizedTerm));
    });

    this.pageIndex = 0;
    this.updatePagination();
  }

  onSearch(): void {
    this.filterTransfers(this.searchTerm);
  }

  onInputChange(): void{
    if (!this.searchTerm.trim()){
      this.filteredTransfers = [...this.transfers];
      this.pageIndex = 0;
      this.updatePagination();
    }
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
}
