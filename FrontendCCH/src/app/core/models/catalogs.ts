export interface TipoContacto{
  id: number,
  descripcion: string;
}

export interface Linea{
  IDLinea: number,
  Nombre: string;
}

export interface CreateLineDto{
  Nombre: string;
}

export interface GetLineDto{
  IDLinea: number,
  Nombre: string;
}

export interface editLineDto{
  IDLinea: number,
  Nombre: string;
}

export interface Marca{
  IDMarca: number,
  Nombre: string;
}

export interface CreateBrandDto{
  Nombre: string,
}

export interface getBrandDto{
  IDMarca: number,
  Nombre: string
}

export interface editBrandDto{
  IDMarca: number,
  Nombre: string
}


export interface UnidadMedida{
  IDUnidadMedida: number,
  Nombre: string;
}

export interface createUMedidaDto{
  Nombre: string;
}

export interface GetUnidadMedidaDto{
  IDUnidadMedida: number,
  Nombre: string;
}

export interface editUnidadMedidaDto{
  IDUnidadMedida: number,
  Nombre: string;
}

export interface EmpresaSelect {
  IDEmpresa: number;
  Folio: string;
  Nombre: string;
}


export interface Empresas {
  IDEmpresa: number;
  Folio: string;
  Nombre: string;
  RFC: string | null;
domicilio: {
  IDDomicilio: number;
  Pais: string;
  CodigoPostal: string;
  Estado: string;
  Municipio: string;
  Ciudad: string;
  Colonia: string;
  Calle: string;
  NumInterior: string;
  NumExterior: string;
} | null;


}

export interface createCompanieDto {
  Folio: string;
  Nombre: string;
  RFC?: string | null;
  domicilio:{
    Pais: string,
    CodigoPostal: string,
    Estado: string,
    Municipio: string,
    Ciudad: string,
    Colonia: string,
    Calle: string,
    NumInterior: string,
    NumExterior: string,
},

}

export interface getEmpresaDto {
  IDEmpresa: number;
  Folio: string;
  Nombre: string;
  RFC: string | null;
  domicilio: {
    IDDomicilio: number;
    Pais: string;
    CodigoPostal: string;
    Estado: string;
    Municipio: string;
    Ciudad: string;
    Colonia: string;
    Calle: string;
    NumInterior: string;
    NumExterior: string;
  } | null;
}

export interface editEmpresaDto {
  IDEmpresa: number;
  Folio: string;
  Nombre: string;
  RFC?: string | null;
  domicilio:{
    IDDomicilio:number,
    Pais: string,
    CodigoPostal: string,
    Estado: string,
    Municipio: string,
    Ciudad: string,
    Colonia: string,
    Calle: string,
    NumInterior: string,
    NumExterior: string,
  },
}

//Search for CP
export interface getSearchForCP{
  cp: string;
  pais: string;
  estado: string;
  municipio: string;
  ciudad: string;
  colonias: string[];
}



//Providers
export interface getProvidersDto{
  IDProveedor: number,
  Codigo: string,
  Nombre: string,
  RFC: string,
  domicilio:{
    id: number,
    pais: string,
    codigoPostal: string,
    estado: string,
    municipio: string,
    ciudad: string,
    colonia: string,
    calle: string,
    numInterior: string,
    numExterior: string,
  },
  FechaRegistro: string,
  Activo: boolean
}

export interface getProviderDto{
  IDProveedor: number,
  Codigo: string,
  Nombre: string,
  RFC: string,
  domicilio:{
    IDDomicilio: number,
    Pais: string,
    CodigoPostal: string,
    Estado: string,
    Municipio: string,
    Ciudad: string,
    Colonia: string,
    Calle: string,
    NumInterior: string,
    NumExterior: string,
  },
  FechaRegistro: string,
  Activo: boolean
}

export interface createProviderDto{
  Codigo: string,
  Nombre: string,
  RFC: string,
  domicilio:{
    Pais: string,
    CodigoPostal: string,
    Estado: string,
    Municipio: string,
    Ciudad: string,
    Colonia: string,
    Calle: string,
    NumInterior: string,
    NumExterior: string,
  },
  FechaRegistro: string,
  Activo: boolean
}

export interface editProviderDto{
  IDProveedor: number,
  Codigo: string,
  Nombre: string,
  RFC: string,
  domicilio:{
    IDDomicilio:number,
    Pais: string,
    CodigoPostal: string,
    Estado: string,
    Municipio: string,
    Ciudad: string,
    Colonia: string,
    Calle: string,
    NumInterior: string,
    NumExterior: string,
  },
  FechaRegistro: string,
  Activo: boolean
}

//Sucursales

export interface getBranchesDto{
  IDSucursal: number,
  Codigo: string,
  Nombre: string,
  FechaRegistro: string,
  Activo: boolean,
  domicilios:{
    IDDomicilio: number,
    Pais: string,
    CodigoPostal: string,
    Estado: string,
    Municipio: string,
    Ciudad: string,
    Colonia: string,
    Calle: string,
    NumInterior: string,
    NumExterior: string
  }
}

export interface createBrancheDto{
  Codigo: string,
  Nombre: string,
  domicilio: {
    Pais: string,
    CodigoPostal: string,
    Estado: string,
    Municipio: string,
    Ciudad: string,
    Colonia: string,
    Calle: string,
    NumInterior: string,
    NumExterior: string
  }
  FechaRegistro: string,
  Activo: boolean
}

export interface getBranchDto{
  IDSucursal: number,
  Codigo: string,
  Nombre: string,
  domicilios: {
    IDDomicilio: number,
    Pais: string,
    CodigoPostal: string,
    Estado: string,
    Municipio: string,
    Ciudad: string,
    Colonia: string,
    Calle: string,
    NumInterior: string,
    NumExterior: string
  }
  FechaRegistro: string,
  Activo: boolean
}

export interface editBranchDto{
  IDSucursal: number,
  Codigo: string,
  Nombre: string,
  domicilio: {
    IDDomicilio: number,
    Pais: string,
    CodigoPostal: string,
    Estado: string,
    Municipio: string,
    Ciudad: string,
    Colonia: string,
    Calle: string,
    NumInterior: string,
    NumExterior: string
  }
  FechaRegistro: string,
  Activo: boolean
}

//Almacenes
export interface getWarehousesDto{
  IDAlmacen: number,
  Codigo: string,
  Nombre: string,
  FechaRegistro: string,
  Activo: boolean,
  empresa: {
    IDEmpresa: number,
    Folio: string,
    Nombre: string,
  }
  sucursal: {
    IDSucursal: number,
    Codigo: string,
    Nombre: string,
  }
}

export interface getWarehouseDto{
  IDAlmacen: number,
  Codigo: string,
  Nombre: string,
  FechaRegistro: string,
  Activo: boolean,
  empresa: {
    IDEmpresa: number,
    Folio: string,
    Nombre: string,
  }
  sucursal: {
    IDSucursal: number,
    Codigo: string,
    Nombre: string,
  }
}

export interface createWarehouseDto{
    IDEmpresa: number,
    IDSucursal: number,
    Codigo: string,
    Nombre: string,
}


export interface editWarehouseDto{
  IDAlmacen: number,
  Codigo: string,
  Nombre: string,
}

