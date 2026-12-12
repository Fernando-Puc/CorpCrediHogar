import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { PurchasesService } from '../../../../../core/services/purchases.service';
import { getPurchaseDto } from '../../../../../core/models/purchases';

@Component({
  selector: 'app-previewcompra',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './previewcompra.html',
  styleUrl: './previewcompra.scss',
})
export class PreviewCompra implements OnInit {

  public purchase?: getPurchaseDto;
  public isLoading = true;

  constructor(
    @Inject(MAT_DIALOG_DATA) public IDPurchase: number,
    private purchases: PurchasesService,
    private ChangeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.purchases.getPurchase(this.IDPurchase).subscribe({
      next: (obj) => {
        this.purchase = obj.data;
        this.isLoading = false;
        this.ChangeDetectorRef.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.ChangeDetectorRef.markForCheck();
      }
    });
  }

  printPurchase(): void {
    window.print();
  }

  get subtotal(): number {
    return Number(this.purchase?.Subtotal ?? 0);
  }

  get descuentos(): number {
    return Number(this.purchase?.Descuentos ?? 0);
  }

  get impuestos(): number {
    return Number(this.purchase?.Impuestos ?? 0);
  }

  get total(): number {
    return Number(this.purchase?.Total ?? 0);
  }

  get totalProductos(): number {
    return Number(this.purchase?.TotalProductos ?? 0);
  }

  get fechaCompra(): string {
    if (!this.purchase?.FechaRegistro) return '';

    return new Date(this.purchase.FechaRegistro).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  get domicilioEmpresa(): string {
    const d = this.purchase?.empresa?.domicilio;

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

  get domicilioProveedor(): string {
    const d = this.purchase?.proveedor?.domicilio;

    if (!d) return 'Domicilio no registrado';

    return [
      d.Calle,
      d.NumExterior,
      d.NumInterior,
      d.Colonia
    ].filter(Boolean).join(', ');
  }

  get lugarExpedicion(): string {
    const d = this.purchase?.empresa?.domicilio;

    if (!d) return 'N/A';

    return [
      d.Municipio,
      d.Estado,
      d.Pais
    ].filter(Boolean).join(', ');
  }


  get importeConLetra(): string {
    const importe = this.total;

    if (!Number.isFinite(importe)) return '';

    const centavosTotales = Math.round((importe + Number.EPSILON) * 100);
    const pesos = Math.floor(centavosTotales / 100);
    const centavos = centavosTotales % 100;

    const letras = this.numeroALetras(pesos);

    return `${letras} PESOS ${centavos.toString().padStart(2, '0')}/100 M.N.`;
  }

  private numeroALetras(numero: number): string {
    if (numero === 0) return 'CERO';

    if (numero > 999999999999) return 'IMPORTE FUERA DE RANGO';

    const millones = Math.floor(numero / 1000000);
    const miles = Math.floor((numero % 1000000) / 1000);
    const unidades = numero % 1000;

    let resultado = '';

    if (millones > 0) {
      resultado += millones === 1
        ? 'UN MILLÓN'
        : `${this.convertirGrupo(millones)} MILLONES`;
    }

    if (miles > 0) {
      resultado += (resultado ? ' ' : '') +
        (miles === 1 ? 'MIL' : `${this.convertirGrupo(miles)} MIL`);
    }

    if (unidades > 0) {
      resultado += (resultado ? ' ' : '') +
        this.convertirGrupo(unidades);
    }

    return resultado.trim();
  }

  private convertirGrupo(numero: number): string {
    const unidades = [
      '', 'uno', 'dos', 'tres', 'cuatro', 'cinco',
      'seis', 'siete', 'ocho', 'nueve', 'diez',
      'once', 'doce', 'trece', 'catorce', 'quince',
      'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
      'veinte', 'veintiuno', 'veintidós', 'veintitrés',
      'veinticuatro', 'veinticinco', 'veintiséis',
      'veintisiete', 'veintiocho', 'veintinueve'
    ];

    const decenas = [
      '', '', '', 'treinta', 'cuarenta', 'cincuenta',
      'sesenta', 'setenta', 'ochenta', 'noventa'
    ];

    const centenas = [
      '', 'ciento', 'doscientos', 'trescientos',
      'cuatrocientos', 'quinientos', 'seiscientos',
      'setecientos', 'ochocientos', 'novecientos'
    ];

    let resultado = '';
    const centena = Math.floor(numero / 100);
    const resto = numero % 100;

    if (numero === 100) return 'CIEN';

    if (centena > 0) {
      resultado += centenas[centena] + ' ';
    }

    if (resto < 30) {
      resultado += unidades[resto];
    } else {
      const decena = Math.floor(resto / 10);
      const unidad = resto % 10;

      resultado += decenas[decena];

      if (unidad > 0) {
        resultado += ' y ' + unidades[unidad];
      }
    }

    resultado = resultado.trim();

    // Conversión a masculino: uno -> un, veintiuno -> veintiún.
    resultado = resultado.replace(/veintiuno$/, 'veintiún');
    resultado = resultado.replace(/uno$/, 'un');

    return resultado.toUpperCase();
  }
}
