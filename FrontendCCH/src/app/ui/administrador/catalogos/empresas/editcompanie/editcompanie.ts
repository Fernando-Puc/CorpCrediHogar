
import { editEmpresaDto, getEmpresaDto } from './../../../../../core/models/catalogs';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { ActionButtonComponent } from '../../../../generic components/actionButton/actionButton.component';
import { TextInputComponent } from '../../../../generic components/input/input.component.';
import { NgSelectModule } from '@ng-select/ng-select';
import { ReactiveFormsModule, FormGroup, FormControl } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { CatalogsService } from '../../../../../core/services/catalogs.service';
import { MatDialog } from '@angular/material/dialog';
import { makeRequired } from '../../../../../core/validators/makeRequired.validator';
import { NOT_FOUND_POSTALG, UNSAVED_DIALOG } from '../../../../../core/models/dialog';
import { ConfirmSaveComponent } from '../../../../dialog/confirm-save/confirm-save.component';
import { catchError, debounceTime, distinctUntilChanged, filter, of, switchMap } from 'rxjs';
import { ConfirmUnsavedComponent } from '../../../../dialog/confirm-unsaved/confirm-unsaved.component';
import { lengthValidator } from '../../../../../core/validators/length.validator';
import { nameValidator } from '../../../../../core/validators/nameValidator';
import { rfcValidator } from '../../../../../core/validators/rfc.validator';
import { numberValidator } from '../../../../../core/validators/numberValidator';

@Component({
  selector: 'app-editcompanie',
  standalone: true,
  imports: [
    ActionButtonComponent,
    TextInputComponent,
    NgSelectModule,
    ReactiveFormsModule,
    CommonModule
  ],
  templateUrl: './editcompanie.html',
  styleUrl: './editcompanie.scss',
})
export class Editcompanie implements OnInit {

  formGroup: FormGroup;

  colonias: string[] = [];
  estados: string[] = [];
  municipios: string[] = [];
  ciudades: string[] = [];

  agregarTexto = (texto: string) => {
    const valor = texto.trim();
    return valor ? { $ngOptionValue: valor, $ngOptionLabel: valor } : null;
  };

  private cdr = inject(ChangeDetectorRef);

  cargarOpcionesCP(domicilio: { CodigoPostal?: string; Estado?: string; Municipio?: string; Ciudad?: string; Colonia?: string } | null | undefined): void {
    const cp = domicilio?.CodigoPostal ?? '';
    if (cp.length !== 5) return;

    this.catalogs.searchForCP(cp).subscribe({
      next: resp => {
        if (!resp?.data) return;
        const info = resp.data;
        const unir = (lista: string[], guardado?: string): string[] =>
          [...new Set([...lista, guardado ?? ''])].filter(valor => !!valor);

        this.estados = unir([info.estado], domicilio?.Estado);
        this.municipios = unir([info.municipio], domicilio?.Municipio);
        this.ciudades = unir([info.ciudad], domicilio?.Ciudad);
        this.colonias = unir(info.colonias ?? [], domicilio?.Colonia);
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }

  private IDEmpresa: number | undefined;
  private IDDomicilio: number | undefined;
  private companie: getEmpresaDto | undefined;

  constructor(
    private router: Router,
    private catalogs: CatalogsService,
    private route: ActivatedRoute,
    private dialog: MatDialog
  ) {
    this.formGroup = new FormGroup({
      folio: new FormControl('', [makeRequired, lengthValidator({min: 3, max: 4})]),
      nombre: new FormControl('', [makeRequired, nameValidator, lengthValidator({ min: 2, max: 30 })]),
      rfc: new FormControl('', [makeRequired, rfcValidator]),
      pais: new FormControl('Mexico', [makeRequired]),
      codigoPostal: new FormControl('', [makeRequired, numberValidator ,lengthValidator({min: 5, max: 5})]),
      estado: new FormControl('', [makeRequired]),
      municipio: new FormControl('', [makeRequired]),
      ciudad: new FormControl('', [makeRequired]),
      colonia: new FormControl('', [makeRequired]), 
      calle: new FormControl('', [makeRequired, lengthValidator({min: 5, max: 30})]),
      numInterior: new FormControl(''),
      numExterior: new FormControl(''),
    });
  }

  ngOnInit(): void {

    this.IDEmpresa = parseInt(
      this.route.snapshot.paramMap.get('IDEmpresa') ?? ''
    );

    if (this.IDEmpresa) {
      this.loadCompanieData();
    }

    this.formGroup.get('codigoPostal')?.valueChanges.pipe(
      filter(cp => cp?.length === 5),
      debounceTime(400),
      distinctUntilChanged(),
      switchMap(cp =>
        this.catalogs.searchForCP(cp).pipe(
          catchError(() => {
            this.limpiarDomicilio();
            this.mostrarCPNoEncontrado();
            return of(null);
          })
        )
      )
    ).subscribe(resp => {

      if (!resp?.data) return;

      const info = resp.data;

      this.estados = info.estado ? [info.estado] : [];
      this.municipios = info.municipio ? [info.municipio] : [];
      this.ciudades = info.ciudad ? [info.ciudad] : [];
      this.colonias = info.colonias ?? [];

      this.formGroup.patchValue({
        estado: info.estado,
        municipio: info.municipio,
        ciudad: info.ciudad,
        colonia: '',
      });
    });
  }

  limpiarDomicilio(): void {
    this.estados = [];
    this.municipios = [];
    this.ciudades = [];
    this.colonias = [];

    this.formGroup.patchValue({
      estado: '',
      municipio: '',
      ciudad: '',
      colonia: ''
    });
  }

  mostrarCPNoEncontrado(): void {
    this.dialog.open(ConfirmSaveComponent, {
      width: '30%',
      data: NOT_FOUND_POSTALG,
      disableClose: true,
    });
  }

  loadCompanieData(): void {

    if (this.IDEmpresa) {

      this.catalogs.getCompanie(this.IDEmpresa).subscribe(resp => {

        this.companie = resp.data;

        if (this.companie) {

          this.IDDomicilio = this.companie.domicilio?.IDDomicilio;

          if (this.companie.domicilio) {
            const d = this.companie.domicilio;
            this.estados = d.Estado ? [d.Estado] : [];
            this.municipios = d.Municipio ? [d.Municipio] : [];
            this.ciudades = d.Ciudad ? [d.Ciudad] : [];
            this.colonias = d.Colonia ? [d.Colonia] : [];
          }

          this.formGroup.patchValue({
            folio: this.companie.Folio,
            nombre: this.companie.Nombre,
            rfc: this.companie.RFC ?? '',

            pais: this.companie.domicilio?.Pais ?? 'Mexico',
            codigoPostal: this.companie.domicilio?.CodigoPostal ?? '',
            estado: this.companie.domicilio?.Estado ?? '',
            municipio: this.companie.domicilio?.Municipio ?? '',
            ciudad: this.companie.domicilio?.Ciudad ?? '',
            colonia: this.companie.domicilio?.Colonia ?? '',

            calle: this.companie.domicilio?.Calle ?? '',
            numInterior: this.companie.domicilio?.NumInterior ?? '',
            numExterior: this.companie.domicilio?.NumExterior ?? '',
          }, {
            emitEvent: false
          });

          this.cargarOpcionesCP(this.companie.domicilio);

        }
      });
    }
  }

  onSubmit(): void {

    if (this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      return;
    }

    if (this.IDEmpresa === undefined) {
      return;
    }

    if (this.IDDomicilio === undefined) {
      console.error('No se encontró el IDDomicilio de la empresa');
      return;
    }

    const updateCompanieDto: editEmpresaDto = {

      IDEmpresa: this.IDEmpresa,

      Folio: this.formGroup.value.folio,
      Nombre: this.formGroup.value.nombre,
      RFC: this.formGroup.value.rfc,

      domicilio: {
        IDDomicilio: this.IDDomicilio,
        Pais: this.formGroup.value.pais,
        CodigoPostal: this.formGroup.value.codigoPostal,
        Estado: this.formGroup.value.estado,
        Municipio: this.formGroup.value.municipio,
        Ciudad: this.formGroup.value.ciudad,
        Colonia: this.formGroup.value.colonia,
        Calle: this.formGroup.value.calle,
        NumInterior: this.formGroup.value.numInterior,
        NumExterior: this.formGroup.value.numExterior,
      }
    };

    this.catalogs.editCompanie(updateCompanieDto).subscribe(
      response => {
        console.log('Empresa editada exitosamente', response);

        this.router.navigate([
          'administrador/catalogs/empresas'
        ]);
      },
      error => {
        console.error('Error al editar la empresa', error);
      }
    );
  }

  closeDialog(): void {
    this.dialog.closeAll();

    this.router.navigate([
      'administrador/catalogs/empresas'
    ]);
  }

  openDialog(): void {

    const dialogref = this.dialog.open(ConfirmUnsavedComponent, {
      width: '30%',
      data: UNSAVED_DIALOG,
      disableClose: true
    });

    dialogref.afterClosed().subscribe(resp => {
      if (resp) {
        this.closeDialog();
      }
    });
  }
}
