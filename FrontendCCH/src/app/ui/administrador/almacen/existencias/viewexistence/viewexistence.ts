import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ExistenciaDto } from '../../../../../core/models/existences';
import { ExistencesService } from '../../../../../core/services/existence.service';

@Component({
  selector: 'app-viewexistence',
  standalone: true,
  imports: [MatIconModule, MatDialogModule, MatButtonModule, CommonModule],
  templateUrl: './viewexistence.html',
  styleUrl: './viewexistence.scss',
})
export class Viewexistence implements OnInit {

  public existence?: ExistenciaDto;

  constructor(@Inject(MAT_DIALOG_DATA) public IDExistencia: number, private existencess: ExistencesService, private ChangeDetectorRef: ChangeDetectorRef){}

  ngOnInit(): void {
    this.existencess.getExistence(this.IDExistencia).subscribe(obj=>{
      this.existence = obj.data;
      this.ChangeDetectorRef.markForCheck();
    })
  }
}
