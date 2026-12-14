
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Inject, OnInit} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { getInventoryMovementDto } from '../../../../../core/models/inventorymovements';
import { InventoryMovementsService } from '../../../../../core/services/inventorymovements.service';

@Component({
  selector: 'app-previewinventorymovement',
  standalone: true,
  imports: [ CommonModule, MatIconModule, MatDialogModule, MatButtonModule],
  templateUrl: './previewmovementinventory.html',
  styleUrl: './previewmovementinventory.scss',
})
export class PreviewInventoryMovement implements OnInit {

  public movement?: getInventoryMovementDto;
  public isLoading = true;

  constructor(
    @Inject(MAT_DIALOG_DATA) public IDMovimientoInventario: number,
    private movements: InventoryMovementsService,
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.movements.getMovement(this.IDMovimientoInventario).subscribe({
      next: (obj) => {
        this.movement = obj.data;
        this.isLoading = false;

        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        this.isLoading = false;

        this.changeDetectorRef.markForCheck();
      }
    });
  }

  printMovement(): void {
    window.print();
  }

  get fechaMovimiento(): string {
    if (!this.movement?.FechaRegistro) {
      return '';
    }

    return new Date(this.movement.FechaRegistro).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  get totalUnidades(): number {
    return this.movement?.detalle?.reduce(
      (total, item) => total + Number(item.Cantidad || 0),
      0
    ) ?? 0;
  }

  get cantidadPartidas(): number {
    return this.movement?.detalle?.length ?? 0;
  }

  get cantidadProductos(): number {
    return new Set(
      this.movement?.detalle?.map(item => item.IDProducto) ?? []
    ).size;
  }

    get domicilioEmpresa(): string {
  const d = this.movement?.empresa?.domicilio;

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


}
