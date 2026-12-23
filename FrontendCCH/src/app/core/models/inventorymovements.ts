
export interface getInventoryMovementDto {
  IDMovimientoInventario: number;
  Serie: string;
  Folio: number;
  IDEmpresa: number;
  IDAlmacen: number;
  FechaRegistro: string;
  TipoMovimiento: 'Entrada' | 'Salida';
  Concepto: string;
  Notas: string;
  Estado: string;

  empresa?: {
    IDEmpresa: number;
    Folio: string;
    Nombre: string;
    RFC: string;
    domicilio: DomicilioMovement | null
  };

  almacen?: {
    IDAlmacen: number;
    Codigo: string;
    Nombre: string;
    sucursal?: {
      IDSucursal: number;
      Nombre: string;
    }
  };

  detalle?: InventoryMovementDetail[];
}

export interface InventoryMovementDetail {
  IDMovimiento?: number;
  IDMovimientoInventario?: number;
  IDProducto: number;
  Cantidad: number;

  producto?: {
    IDProducto: number;
    Codigo: string;
    Nombre: string;
    unidad_medida?: {
      Nombre: string;
    };
  };
}

export interface CreateInventoryMovement {
  Serie: string;
  Folio: number;
  IDEmpresa: number;
  IDAlmacen: number;
  FechaRegistro: string;
  TipoMovimiento: 'Entrada' | 'Salida';
  Concepto?: string;
  Notas?: string;

  detalle: {
    IDProducto: number;
    Cantidad: number;
  }[];
}

export interface InventoryMovementView {
  IDProducto: number;
  CodigoProducto: string;
  NombreProducto: string;
  UnidadMedidaProducto: string;
  Cantidad: number;
}

export interface DomicilioMovement {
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
