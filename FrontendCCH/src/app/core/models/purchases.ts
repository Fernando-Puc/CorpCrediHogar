export interface getPurchasesDto {
  IDCompra: number;
  Serie: string;
  Folio: string;
  IDProveedor: number;
  FechaRegistro: string;
  Concepto: string;
  TotalProductos: number;
  Subtotal: number;
  Descuentos: number;
  Impuestos: number;
  Total: number;
  Estado: string;
  proveedor?: { Codigo: string; Nombre: string };
  empresa?: { IDEmpresa: number; Folio: string; Nombre: string } | null;
}

export interface PurchaseMovementDto {
  IDProducto: number;
  IDAlmacen: number;
  Cantidad: number;
  Precio: number;
  DescuentoPorcentaje: number;
  Descuento?: number;
  TasaIVA: number;
}

export interface PurchaseMovementView extends PurchaseMovementDto {
  CodigoProducto: string;
  NombreProducto: string;
  UnidadMedidaProducto: string;
  CodigoAlmacen: string;
  NombreAlmacen: string;
  Neto: number;
  Descuento: number;
  IVA: number;
  Total: number;
}

export interface PurchaseMovementDraft {
  producto: number | string | null;
  almacen: number | string | null;
  cantidad: string | null;
  precio: string | null;
  descuentoPorcentaje: string | null;
  tipoDescuento?: 'porcentaje' | 'importe';
  tasaIVA: number;
  IDEmpresa?: number | null;
}

export interface purchaseDraftDto {
  ProductoPendiente?: PurchaseMovementDraft | null;
  Serie: string | null;
  Folio: string | null;
  IDProveedor: number | null;
  Concepto: string;
  movimientos: PurchaseMovementDto[];
}

export interface createPurchaseDto {
  IDBorrador?: number | null;
  Serie: string;
  Folio: string;
  IDProveedor: number;
  Concepto: string;
  movimientos: PurchaseMovementDto[];
}


export interface PurchaseDetailLineDto extends PurchaseMovementView {
  IDMovimiento: number;
}


export interface getPurchaseDto {
  IDCompra: number;
  Serie: string;
  Folio: string;
  IDProveedor: number;
  FechaRegistro: string;
  Concepto: string;
  TotalProductos: number;
  Subtotal: number;
  Descuentos: number;
  Impuestos: number;
  Total: number;
  Estado: string;
  ProductoPendiente?: PurchaseMovementDraft | null;

  empresa?: EmpresaCompraDto | null;

  proveedor: {
    IDProveedor?: number;
    Codigo: string;
    Nombre: string;
    RFC: string;
    Telefono?: string | null;
    domicilio?: DomicilioCompraDto | null;
  } | null;

  movimientos: PurchaseDetailLineDto[];
}


export interface DomicilioCompraDto {
  IDDomicilio?: number;
  Pais?: string;
  CodigoPostal?: string;
  Estado?: string;
  Municipio?: string;
  Ciudad?: string;
  Colonia?: string;
  Calle?: string;
  NumInterior?: string;
  NumExterior?: string;
}

export interface EmpresaCompraDto {
  IDEmpresa: number;
  Folio: string;
  Nombre: string;
  RFC?: string | null;
  domicilio?: DomicilioCompraDto | null;
}
