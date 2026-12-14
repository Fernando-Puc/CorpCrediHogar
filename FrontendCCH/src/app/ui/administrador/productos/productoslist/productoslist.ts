import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActionButtonComponent } from "../../../generic components/actionButton/actionButton.component";
import { SafeHtmlPipe } from "../../../../core/shared/shared/pipes/safeHtml.pipe";
import { getproductsDto } from "../../../../core/models/products";
import { chevronLeftIcon, chevronRightIcon, editIcon, eyeIcon, trashIcon } from "../../../../core/shared/shared/constants/icons.constants";
import { Router } from "@angular/router";
import { ProductsService } from "../../../../core/services/products.service";
import { MatDialog } from "@angular/material/dialog";
import { Viewproduct } from "../viewproduct/viewproduct";
import { ConfirmDeleteComponent } from "../../../dialog/confirm-delete/confirm-delete.component";
import { DELETE_DIALOG_PRODUCT } from "../../../../core/models/dialog";
import * as XLSX from 'xlsx-js-style';


@Component({
  selector: 'app-productoslist',

  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    ActionButtonComponent,
    SafeHtmlPipe
  ],

  templateUrl: './productoslist.html',

  styleUrl: './productoslist.scss'
})
export class Productoslist implements OnInit {
  products: getproductsDto[] = [];
  filteredProducts: getproductsDto[] = [];
  pageIndex: number = 0;
  pageSize: number = 15;
  productCount: number = 0;
  numberOfPages: number = 0;
  searchTerm: string = '';
  isresult: boolean = true;
  isloading: boolean = true;
  paginationIcons = { left: chevronLeftIcon, right: chevronRightIcon };

  actionIcons = [ eyeIcon, editIcon, trashIcon];

  constructor( private router: Router, private service: ProductsService, private changeDetectorRef: ChangeDetectorRef, private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.getAllProducts();
  }

  getAllProducts(): void {
    this.isloading = true;
    this.service.getProducts().subscribe({
      next: response => {
        const productsData: getproductsDto[] = Array.isArray(response.data) ? response.data: [];
        this.products = [...productsData].sort(
          ( productA: getproductsDto, productB: getproductsDto) => {
            const codigoA = String(productA.codigo ?? '');
            const codigoB = String(productB.codigo ?? '');
            return codigoA.localeCompare(codigoB, undefined,
              { numeric: true, sensitivity: 'base'}
            );
          });

        this.filteredProducts = [...this.products];
        this.pageIndex = 0;
        this.isresult = this.products.length > 0;
        this.isloading = false;
        this.updatePagination();
        this.changeDetectorRef.markForCheck();
      },

      error: error => {
        this.products = [];
        this.filteredProducts = [];
        this.pageIndex = 0;
        this.productCount = 0;
        this.numberOfPages = 0;
        this.isresult = false;
        this.isloading = false;
        this.changeDetectorRef.markForCheck();
      }
    });
  }
  updatePagination(): void {
    this.productCount = this.filteredProducts.length;
    this.numberOfPages = this.productCount > 0 ?
      Math.ceil( this.productCount / this.pageSize): 0;
    if ( this.numberOfPages > 0 && this.pageIndex >= this.numberOfPages) {
      this.pageIndex = this.numberOfPages - 1;
    }
    if (this.numberOfPages === 0) {
      this.pageIndex = 0;
    }
  }

  filterProducts(term: string): void {
    const normalizedTerm = term.trim().toLowerCase();
    if (!normalizedTerm) {
      this.filteredProducts = [...this.products];
      this.pageIndex = 0;
      this.updatePagination();
      return;
    }

    this.filteredProducts = this.products.filter(product => {
        const productValues = [
          product.codigo,
          product.nombre,
          product.linea?.nombre,
          product.marca?.nombre,
          product.unidadMedida?.nombre,
          product.claveSAT
        ];
        return productValues.some(value => {
          return String(value ?? '').toLowerCase()
            .includes(normalizedTerm);
        });
      });

    this.pageIndex = 0;
    this.updatePagination();
  }


  onSearch(): void {
    this.filterProducts(this.searchTerm);
  }


  onInputChange(): void {
    if (!this.searchTerm.trim()) {
      this.filteredProducts = [
        ...this.products
      ];
      this.pageIndex = 0;
      this.updatePagination();
    }
  }

  getPagedData(): getproductsDto[] {
    const start = this.pageIndex * this.pageSize;
    const end = start + this.pageSize;
    let productsPage = this.filteredProducts.slice( start, end);
    if (productsPage.length < this.pageSize) {
      const emptyProductsCount = this.pageSize - productsPage.length;
      const emptyProducts =
        Array.from({length: emptyProductsCount}, () => ({} as getproductsDto));
      productsPage = productsPage.concat( emptyProducts);
    }
    return productsPage;
  }

  nextPage(): void {
    if ( this.pageIndex < this.numberOfPages - 1) {
      this.pageIndex++;
    }
  }

  previousPage(): void {
    if (this.pageIndex > 0) {
      this.pageIndex--;
    }

  }

  navigateToAddNew(): void {
    this.router.navigate(['administrador/createproducts']);
  }


  editProduct(
    IDProducto: number): void {
      this.router.navigate(['/administrador/editproduct', IDProducto]);
  }

  viewProduct(IDProducto:number): void{
    this.dialog.open(Viewproduct, {
      width: '950px',
      data: IDProducto
    });
  }


  deleteProduct(IDProducto: number): void{
    const dialogRef = this.dialog.open(ConfirmDeleteComponent, {
      width: '30%',
      data: DELETE_DIALOG_PRODUCT,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result=>{
      if(result){
        this.service.deleteProduct(IDProducto).subscribe({
          next:() => {
            this.getAllProducts();
          },
          error:() => {}
        });
      }
    });
  }

  exportToExcel(): void {
  if (this.filteredProducts.length === 0) {
    return;
  }

  const productsData = this.filteredProducts.map(product => ({
    ID: product.IDProducto ?? '',
    Código: product.codigo ?? '',
    Nombre: product.nombre ?? '',
    Línea: product.linea?.nombre ?? '',
    Marca: product.marca?.nombre ?? '',
    Unidad: product.unidadMedida?.nombre ?? '',
    'Clave SAT': product.claveSAT ?? ''
  }));

  const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([
    ['SISTEMA CREDIHOGAR'],
    ['CATÁLOGO DE PRODUCTOS'],
    ['Listado general de productos registrados'],
    [`Fecha de generación: ${new Date().toLocaleDateString('es-MX')}`],
    [],
    Object.keys(productsData[0])
  ]);

  // Agregar los registros a partir de la fila 7.
  XLSX.utils.sheet_add_json(worksheet, productsData, {
    origin: 'A7',
    skipHeader: true
  });

  // Combinar celdas del encabezado.
  worksheet['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 6 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 6 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 6 } }
  ];

  // Ancho de columnas.
  worksheet['!cols'] = [
    { wch: 10 },
    { wch: 20 },
    { wch: 40 },
    { wch: 25 },
    { wch: 25 },
    { wch: 20 },
    { wch: 20 }
  ];

  // Estilo general del encabezado.
  const titleStyle = {
    font: {
      bold: true,
      color: { rgb: 'FFFFFF' },
      sz: 14
    },
    fill: {
      fgColor: { rgb: 'FF5252' }
    },
    alignment: {
      horizontal: 'center',
      vertical: 'center'
    }
  };

  // Estilo del título principal.
  if (worksheet['A1']) {
    worksheet['A1'].s = {
      ...titleStyle,
      font: {
        bold: true,
        color: { rgb: 'FFFFFF' },
        sz: 16
      }
    };
  }

  // Estilo del subtítulo.
  if (worksheet['A2']) {
    worksheet['A2'].s = titleStyle;
  }

  // Estilo de descripción.
  if (worksheet['A3']) {
    worksheet['A3'].s = {
      font: {
        italic: true,
        color: { rgb: '666666' },
        sz: 11
      },
      alignment: {
        horizontal: 'center',
        vertical: 'center'
      }
    };
  }

  // Estilo de fecha.
  if (worksheet['A4']) {
    worksheet['A4'].s = {
      font: {
        color: { rgb: '666666' },
        sz: 10
      },
      alignment: {
        horizontal: 'right',
        vertical: 'center'
      }
    };
  }

  // Estilo de encabezados de tabla.
  const headerRow = 5;

  for (let col = 0; col < 7; col++) {
    const cellAddress = XLSX.utils.encode_cell({
      r: headerRow,
      c: col
    });

    if (worksheet[cellAddress]) {
      worksheet[cellAddress].s = {
        font: {
          bold: true,
          color: { rgb: 'FFFFFF' },
          sz: 11
        },
        fill: {
          fgColor: { rgb: 'FF5252' }
        },
        alignment: {
          horizontal: 'center',
          vertical: 'center',
          wrapText: true
        },
        border: {
          top: { style: 'thin', color: { rgb: 'FF5252' } },
          bottom: { style: 'thin', color: { rgb: 'FF5252' } },
          left: { style: 'thin', color: { rgb: 'FF5252' } },
          right: { style: 'thin', color: { rgb: 'FF5252' } }
        }
      };
    }
  }

  // Estilo de los registros.
  const borderStyle = {
    top: { style: 'thin', color: { rgb: 'D9D9D9' } },
    bottom: { style: 'thin', color: { rgb: 'D9D9D9' } },
    left: { style: 'thin', color: { rgb: 'D9D9D9' } },
    right: { style: 'thin', color: { rgb: 'D9D9D9' } }
  };

  // Los datos comienzan en la fila 7 (índice 6).
  for (let row = 6; row < productsData.length + 6; row++) {
    for (let col = 0; col < 7; col++) {
      const cellAddress = XLSX.utils.encode_cell({
        r: row,
        c: col
      });

      if (worksheet[cellAddress]) {
        worksheet[cellAddress].s = {
          alignment: {
            vertical: 'center',
            horizontal: 'left'
          },
          border: borderStyle
        };
      }
    }
  }

  // Filtro automático sobre encabezados y registros.
  worksheet['!autofilter'] = {
    ref: `A6:G${productsData.length + 6}`
  };

  // Altura de filas.
  worksheet['!rows'] = [
    { hpt: 25 },
    { hpt: 22 },
    { hpt: 20 },
    { hpt: 18 },
    { hpt: 8 },
    { hpt: 30 }
  ];

  // Crear libro.
  const workbook: XLSX.WorkBook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    'Productos'
  );

  // Nombre del archivo.
  const fecha = new Date();

  const fechaArchivo = [
    fecha.getFullYear(),
    String(fecha.getMonth() + 1).padStart(2, '0'),
    String(fecha.getDate()).padStart(2, '0')
  ].join('-');

  XLSX.writeFile(
    workbook,
    `Productos_${fechaArchivo}.xlsx`
  );
}
}
