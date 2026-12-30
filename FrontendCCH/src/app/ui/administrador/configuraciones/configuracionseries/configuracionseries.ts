import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgSelectModule } from '@ng-select/ng-select';
import { TextInputComponent } from '../../../generic components/input/input.component.';
import { ActionButtonComponent } from '../../../generic components/actionButton/actionButton.component';
import { SerieConfigDto } from '../../../../core/models/series';
import { SeriesService } from '../../../../core/services/series.service';
import { makeRequired } from '../../../../core/validators/makeRequired.validator';
import { lengthValidator } from '../../../../core/validators/length.validator';
import { UpperAlphanumericValidator } from '../../../../core/validators/AlphanumericUpper.validator';

@Component({
  selector: 'app-configuracionseries',
  standalone: true,
  imports: [ReactiveFormsModule, NgSelectModule, TextInputComponent, ActionButtonComponent],
  templateUrl: './configuracionseries.html',
  styleUrl: './configuracionseries.scss',
})
export class Configuracionseries implements OnInit {
  formGroup: FormGroup = new FormGroup({});
  private validators = [makeRequired, UpperAlphanumericValidator, lengthValidator({ min: 1, max: 10 })];
  series: SerieConfigDto[] = [];
  errorMessage: string = '';
  successMessage: string = '';

  tiposSerie = [
    { Nombre: 'Automática', Valor: true },
    { Nombre: 'Manual', Valor: false },
  ];

  constructor(
    private seriesService: SeriesService,
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.seriesService.getSeries().subscribe({
      next: ({ data }) => this.cargarSeries(data),
      error: () => this.mostrarError('No se pudieron cargar las series'),
    });
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.series.length || this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      return;
    }

    const series = this.series.map(s => ({
      IDConfiguracion: s.IDConfiguracion,
      Serie: this.formGroup.value[s.Modulo],
      SerieAutomatica: this.formGroup.value['auto_' + s.Modulo],
    }));

    this.seriesService.updateSeries(series).subscribe({
      next: ({ data }) => {
        this.successMessage = 'Series guardadas correctamente';
        this.cargarSeries(data);
      },
      error: (error: HttpErrorResponse) =>
        this.mostrarError(error.error?.message ?? 'No se pudieron guardar las series'),
    });
  }

  regresar(): void {
    this.router.navigate(['administrador/configuraciones']);
  }

  private cargarSeries(data: SerieConfigDto[]): void {
    data.forEach(s => {
      // Si el campo ya existe, addControl no lo reemplaza.
      this.formGroup.addControl(s.Modulo, new FormControl('', this.validators));
      this.formGroup.addControl('auto_' + s.Modulo, new FormControl(true));
      this.formGroup.patchValue({
        [s.Modulo]: s.Serie,
        ['auto_' + s.Modulo]: s.SerieAutomatica,
      });
    });
    this.series = data;
    this.changeDetectorRef.markForCheck();
  }

  private mostrarError(message: string): void {
    this.errorMessage = message;
    this.changeDetectorRef.markForCheck();
  }
}
