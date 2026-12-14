
import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { TransfersService } from '../../../../../core/services/transfers.service';
import { getTransfersdto } from '../../../../../core/models/transfers';

@Component({
  selector: 'app-previewtransfer',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './previewtransfer.html',
  styleUrl: './previewtransfer.scss',
})
export class PreviewTransfer implements OnInit {

  public transfer?: getTransfersdto;
  public isLoading = true;

  constructor(
    @Inject(MAT_DIALOG_DATA) public IDTraspaso: number,
    private transfers: TransfersService,
    private ChangeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.transfers.getTransfer(this.IDTraspaso).subscribe({
      next: (obj) => {
        this.transfer = obj.data;
        this.isLoading = false;
        this.ChangeDetectorRef.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.ChangeDetectorRef.markForCheck();
      }
    });
  }

  printTransfer(): void {
    window.print();
  }

  get domicilioEmpresa(): string {
  const d = this.transfer?.empresa?.domicilio;

  if (!d) return 'Domicilio no registrado';

  return [
    d.Calle,
    d.NumExterior,
    d.NumInterior,
    d.Colonia,
    d.Municipio,
    d.Estado,
    d.CodigoPostal,
    d.Pais
  ].filter(Boolean).join(', ');
}


  get fechaTraspaso(): string {
    if (!this.transfer?.FechaRegistro) return '';

    return new Date(this.transfer.FechaRegistro).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  get totalUnidades(): number {
    return this.transfer?.detalle?.reduce(
      (total, item) => total + Number(item.Cantidad || 0),
      0
    ) ?? 0;
  }

  get cantidadPartidas(): number {
    return this.transfer?.detalle?.length ?? 0;
  }

  get cantidadProductos(): number {
    return new Set(
      this.transfer?.detalle?.map(item => item.IDProducto) ?? []
    ).size;
  }
}
