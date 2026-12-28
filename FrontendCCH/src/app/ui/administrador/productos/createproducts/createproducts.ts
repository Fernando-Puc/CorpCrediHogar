import { Linea, Marca, UnidadMedida } from './../../../../core/models/catalogs';
import { createProductDto } from './../../../../core/models/products';
import { ProductsService } from './../../../../core/services/products.service';
import { NgSelectModule } from '@ng-select/ng-select';
import { ChangeDetectorRef, Component, Optional } from '@angular/core';
import { CommonModule } from '@angular/common';
import {ReactiveFormsModule, FormGroup, FormBuilder, FormControl, FormsModule,} from '@angular/forms';
import { TextInputComponent } from '../../../generic components/input/input.component.';
import { ActionButtonComponent } from '../../../generic components/actionButton/actionButton.component';
import { makeRequired } from '../../../../core/validators/makeRequired.validator';
import { Router } from '@angular/router';
import { CatalogsService } from '../../../../core/services/catalogs.service';
import { ResponseGet } from '../../../../core/models/responses';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ConfirmUnsavedComponent } from '../../../dialog/confirm-unsaved/confirm-unsaved.component';
import { UNSAVED_DIALOG } from '../../../../core/models/dialog';
import { UpperAlphanumericValidator } from '../../../../core/validators/AlphanumericUpper.validator';
import { lengthValidator } from '../../../../core/validators/length.validator';
import { claveSatValidator } from '../../../../core/validators/claveSat.validator';

@Component({
  selector: 'app-createproducts',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TextInputComponent,
    ActionButtonComponent,
    NgSelectModule,
    FormsModule,
  ],
  templateUrl: './createproducts.html',
  styleUrl: './createproducts.scss',
})

export class Createproducts {
  Linea: Linea[] = [];
  formGroup: FormGroup;
  Marca: Marca[] = [];
  UnidadMedida: UnidadMedida[] = [];
  errorMessage: string = '';

  constructor(
    private router: Router,
    private catalogs: CatalogsService,
    private  productService: ProductsService,
    private dialog: MatDialog,
    private changeDetectorRef: ChangeDetectorRef,
    @Optional() private dialogRef: MatDialogRef<Createproducts, number> | null,
  ) {
    this.formGroup = new FormGroup({
      codigo: new FormControl('', [makeRequired, UpperAlphanumericValidator]),
      nombre: new FormControl('', [makeRequired, lengthValidator({min: 5, max: 40})]),
      linea: new FormControl('', [makeRequired]),
      marca: new FormControl('', [makeRequired]),
      unidadMedida: new FormControl('', [makeRequired]),
      claveSAT: new FormControl('', [makeRequired, claveSatValidator]),
    });

    this.catalogs.getProductLines().subscribe((response: ResponseGet<Linea[]>) => {
      this.Linea = response.data;
    });

    this.catalogs.getProductBrands().subscribe((response: ResponseGet<Marca[]>) => {
      this.Marca = response.data;
    });

    this.catalogs.getUnitMeasurement().subscribe((response: ResponseGet<UnidadMedida[]>) => {
      this.UnidadMedida = response.data;
    });
  }

  onSubmit(){
    if (this.formGroup.invalid){
      this.formGroup.markAllAsTouched();
    }else{
      const createProductDto: createProductDto = {
        Codigo: this.formGroup.value.codigo,
        Nombre: this.formGroup.value.nombre,
        ClaveSAT: this.formGroup.value.claveSAT,
        IDLinea: this.formGroup.value.linea,
        IDMarca: this.formGroup.value.marca,
        IDUnidadMedida: this.formGroup.value.unidadMedida,

      };

      this.productService.createproduct(createProductDto).subscribe(
        (response) => {
          if (this.dialogRef) {
            this.dialogRef.close(response.data?.IDProducto);
            return;
          }
          this.router.navigate(['administrador/productos']);
        },
        (error) => {
          this.errorMessage = error.error?.message ?? 'No se pudo registrar el producto';
          this.changeDetectorRef.markForCheck();
        }
      )
    }
  }

  closeDialog(){
    if (this.dialogRef) {
      this.dialogRef.close();
      return;
    }

    this.dialog.closeAll();
    this.router.navigate(['administrador/productos']);
  }

    openDialog() {
    const dialogref = this.dialog.open(ConfirmUnsavedComponent, {
      width: '30%',
      data: UNSAVED_DIALOG,
      disableClose: true
    });
    dialogref.afterClosed().subscribe(resp =>{
      if(resp){
        this.closeDialog();
      }
    })
  }

}

