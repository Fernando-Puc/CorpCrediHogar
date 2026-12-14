import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { getInventoryMovementDto } from '../../../../../core/models/inventorymovements';
import { InventoryMovementsService } from '../../../../../core/services/inventorymovements.service';
import { MatDialog } from '@angular/material/dialog';
import { PreviewInventoryMovement } from '../previewmovementinventory/previewmovementinventory';

@Component({
  selector: 'app-viewinventorymovement',
  imports: [MatIconModule, MatDialogModule,MatButtonModule, CommonModule],
  templateUrl: './viewinventorymovement.html',
  styleUrl: './viewinventorymovement.scss',
})
export class Viewinventorymovement implements OnInit{
  public movement?: getInventoryMovementDto;

  constructor(@Inject(MAT_DIALOG_DATA) public IDMovimientoInventario: number, private movements: InventoryMovementsService, private changeDetectorRef: ChangeDetectorRef,
    private dialog: MatDialog) {}

  ngOnInit(){
    this.movements.getMovement(this.IDMovimientoInventario).subscribe(obj=>{
      this.movement = obj.data;
      this.changeDetectorRef.markForCheck();
    });
  }

  isCancelled(estado?:string | null) : boolean {
    return String(estado ?? '').toLowerCase() === 'cancelado';
  }

  previewMovement(): void {
  this.dialog.open(PreviewInventoryMovement, {
    width: '1100px',
    maxWidth: '95vw',
    height: '95vh',
    maxHeight: '95vh',
    data: this.IDMovimientoInventario,
    panelClass: 'preview-inventory-dialog'
  });
}
}
