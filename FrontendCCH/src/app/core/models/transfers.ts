export interface getTransfersdto {
  IDTraspaso?: number;
  Serie: string;
  Folio: string;
  IDAlmacenOrigen: number;
  IDAlmacenDestino: number;
  FechaRegistro?: string;
  Concepto: string;
  Estado?: string;

  Empresa?: {
    IDEmpresa: number;
    Nombre: string;
  };

  almacen_origen?: {
    IDAlmacen: number;
    IDEmpresa: number;
    IDSucursal: number;
    Codigo: string;
    Nombre: string;
  };

  almacen_destino?: {
    IDAlmacen: number;
    IDEmpresa: number;
    IDSucursal: number;
    Codigo: string;
    Nombre: string;
  };

  empresa?: {
  IDEmpresa: number;
  Nombre: string;
};

  detalle?: TransferDetail[];
}

export interface TransferDetail {
  IDMovimiento?: number;
  IDTraspaso?: number;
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


export interface TransferMovementView {
  IDProducto: number;
  CodigoProducto: string;
  NombreProducto: string;
  UnidadMedidaProducto: string;
  Cantidad: number;
}

export interface CreateTransfer {
  Serie: string;
  Folio: string;
  IDAlmacenOrigen: number;
  IDAlmacenDestino: number;
  FechaRegistro: string;
  Concepto: string;
  detalle: {
    IDProducto: number;
    Cantidad: number;
  }[];
}
