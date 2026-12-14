import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { getTransfersdto } from '../../../../../core/models/transfers';
import { TransfersService } from '../../../../../core/services/transfers.service';
import { MatDialog } from '@angular/material/dialog';
import { PreviewTransfer } from '../previewtransfer/previewtransfer';

@Component({
  selector: 'app-viewtransfer',
  imports: [MatIconModule, MatDialogModule, MatButtonModule, CommonModule],
  templateUrl: './viewtransfer.html',
  styleUrl: './viewtransfer.scss',
})
export class Viewtransfer implements OnInit {
  public transfer?: getTransfersdto;

  constructor(@Inject(MAT_DIALOG_DATA) public IDTraspaso: number, private transfers: TransfersService, private ChangeDetectorRef: ChangeDetectorRef, private dialog: MatDialog){}

    ngOnInit() {
    this.transfers.getTransfer(this.IDTraspaso).subscribe(obj=>{
      this.transfer = obj.data;
      this.ChangeDetectorRef.markForCheck();
    })
  }

  isCancelled(estado?: string | null) : boolean {
    return String(estado ?? '').toLowerCase() === 'cancelado';
  }

  previewTransfer(): void {
    this.dialog.open(PreviewTransfer, {
      width: '1100px',
      maxWidth: '95vw',
      height: '95vh',
      maxHeight: '95vh',
      data: this.IDTraspaso,
      panelClass: 'preview-transfer-dialog'
    });
  }
}
