import { Linea, Marca, UnidadMedida } from './../../../../core/models/catalogs';
import { createProductDto } from './../../../../core/models/products';
import { ProductsService } from './../../../../core/services/products.service';
import { NgSelectModule } from '@ng-select/ng-select';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {ReactiveFormsModule, FormGroup, FormBuilder, FormControl, FormsModule,} from '@angular/forms';
import { TextInputComponent } from '../../../generic components/input/input.component.';
import { ActionButtonComponent } from '../../../generic components/actionButton/actionButton.component';
import { makeRequired } from '../../../../core/validators/makeRequired.validator';
import { Router } from '@angular/router';
import { CatalogsService } from '../../../../core/services/catalogs.service';
import { ResponseGet } from '../../../../core/models/responses';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmUnsavedComponent } from '../../../dialog/confirm-unsaved/confirm-unsaved.component';
import { UNSAVED_DIALOG } from '../../../../core/models/dialog';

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

  constructor(
    private router: Router,
    private catalogs: CatalogsService,
    private  productService: ProductsService,
    private dialog: MatDialog,
  ) {
    this.formGroup = new FormGroup({
      codigo: new FormControl('', [makeRequired]),
      nombre: new FormControl('', [makeRequired]),
      linea: new FormControl('', [makeRequired]),
      marca: new FormControl('', [makeRequired]),
      unidadMedida: new FormControl('', [makeRequired]),
      claveSAT: new FormControl('', [makeRequired]),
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
          console.log('Producto creado exitosamente', response);
          this.router.navigate(['administrador/productos']);
        },
        (error) => {
          console.error('Error al registrar el producto', error);
        }
      )
    }
  }

  closeDialog(){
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

