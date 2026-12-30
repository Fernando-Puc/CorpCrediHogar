import { Routes } from '@angular/router';
import type { Createpurchases } from './ui/administrador/almacen/compras/createpurchases/createpurchases';

export const routes: Routes = [
    {
    title: 'CrediHogar',
    path: '',
    pathMatch: 'full',
    redirectTo: '/login',
  },
  {
    path: 'login',
    title: 'login',
    loadComponent: () => import('./ui/login/login').then((c) => c.Login),
  },
  {
    title: 'Administrador',
    path: 'administrador',
    loadComponent: () => import('./ui/administrador/navbar-admin/navbar-admin').then((c) => c.NavbarAdmin),
    children: [
      {
        path:'',
        loadComponent: () => import('./ui/administrador/dashboard-adm/dashboard-adm').then((c)=> c.DashboardAdm),
      },
      {
        path:'catalogs',
        loadComponent: () => import('./ui/administrador/catalogos/catalogosmenu/catalogosmenu').then((c)=> c.Catalogosmenu),
      },
      {
        path: 'clientes',
        loadComponent: () => import('./ui/administrador/clientes/clienteslist/clienteslist').then(c => c.Clientes),
      },
      {
        path: 'crearcliente',
        loadComponent: () => import('./ui/administrador/clientes/createclientes/createclientes').then(c=> c.Createclientes),
      },
      {
        path: 'productos',
        loadComponent: () => import('./ui/administrador/productos/productoslist/productoslist').then(c => c.Productoslist),
      },
      {
        path: 'createproducts',
        loadComponent: () => import('./ui/administrador/productos/createproducts/createproducts').then(c => c.Createproducts),
      },
      {
        path:'editproduct/:IDProducto',
        loadComponent: () => import('./ui/administrador/productos/editproduct/editproduct').then(c => c.Editproduct),
      },
      {
        path:'catalogs/empresas',
        loadComponent: () => import('./ui/administrador/catalogos/empresas/companieslist/companieslist').then(c => c.Companieslist)
      },
      {
        path:'catalogs/crearempresa',
        loadComponent: () => import('./ui/administrador/catalogos/empresas/createcompanie/createcompanie').then(c => c.Createcompanie)
      },
      {
        path:'catalogs/editarempresa/:IDEmpresa',
        loadComponent:() => import('./ui/administrador/catalogos/empresas/editcompanie/editcompanie').then(c => c.Editcompanie)
      },
      {
        path: 'catalogs/lineas',
        loadComponent:() => import('./ui/administrador/catalogos/lineas/lineaslist/lineaslist').then(c => c.Lineaslist)
      },
      {
        path: 'catalogs/umedidas',
        loadComponent:() => import('./ui/administrador/catalogos/unidadesmedida/umedidalist/umedidalist').then(c=> c.Umedidalist)
      },
      {
        path: 'catalogs/marcas',
        loadComponent:()=> import('./ui/administrador/catalogos/marcas/brandlist/brandlist').then(c=>c.Brandlist)
      },
      {
        path: 'catalogs/proveedores',
        loadComponent:() => import('./ui/administrador/catalogos/proveedores/providerslist/providerslist').then(c=>c.Providerslist)
      },
      {
        path:'catalogs/crearproveedor',
        loadComponent:()=> import('./ui/administrador/catalogos/proveedores/createprovider/createprovider').then(c=>c.Createprovider)
      },
      {
        path:'editarproveedor/:IDProveedor',
        loadComponent:()=> import('./ui/administrador/catalogos/proveedores/editprovider/editprovider').then(c=>c.Editprovider)
      },

      {
        path:'catalogs/sucursales',
        loadComponent:()=> import('./ui/administrador/catalogos/sucursales/brancheslist/brancheslist').then(c=>c.Brancheslist)
      },
      {
        path:'catalogs/crearsucursal',
        loadComponent:()=> import('./ui/administrador/catalogos/sucursales/createbranch/createbranch').then(c=>c.Createbranch)
      },
      {
        path: 'editarsucursal/:IDSucursal',
        loadComponent:()=> import('./ui/administrador/catalogos/sucursales/editbranch/editbranch').then(c=>c.Editbranch)
      },
      {
        path: 'catalogs/almacenes',
        loadComponent:()=> import('./ui/administrador/catalogos/almacenes/warehouseslist/warehouseslist').then(c=>c.Warehouseslist)
      },
      {
        path: 'catalogs/crearalmacen',
        loadComponent:() => import('./ui/administrador/catalogos/almacenes/createwarehouse/createwarehouse').then(c=>c.Createwarehouse)
      },

      {
        path: 'editaralmacen/:IDAlmacen',
        loadComponent:()=> import('./ui/administrador/catalogos/almacenes/editwarehouse/editwarehouse').then(c=>c.Editwarehouse)
      },
      {
        path: 'almacen',
        loadComponent:() => import ('./ui/administrador/almacen/menualmacen/menualmacen').then(c=>c.Menualmacen)
      },
      {
        path:'almacen/compras',
        loadComponent:() => import('./ui/administrador/almacen/compras/purchaseslist/purchaseslist').then(c=>c.Purchaseslist)
      },
      {
        path:'almacen/crearcompra',
        canDeactivate: [(c: Createpurchases) => c.guardarAlSalir()],
        loadComponent:() => import('./ui/administrador/almacen/compras/createpurchases/createpurchases').then(c=>c.Createpurchases)
      },
      {
        path:'almacen/borradorcompra/:IDCompra',
        canDeactivate: [(c: Createpurchases) => c.guardarAlSalir()],
        loadComponent:() => import('./ui/administrador/almacen/compras/createpurchases/createpurchases').then(c=>c.Createpurchases)
      },
      {
        path: 'almacen/existencias',
        loadComponent:() => import('./ui/administrador/almacen/existencias/existenciaslist/existenciaslist').then(c=>c.Existenceslist)
      },
      {
        path: 'almacen/traspasos',
        loadComponent:() => import('./ui/administrador/almacen/traspasos/transferslist/transferslist').then(c=>c.Transferslist)
      },
      {
        path:'almacen/creartraspaso',
        loadComponent:() => import('./ui/administrador/almacen/traspasos/createtransfer/createtransfer').then(c=>c.Createtransfers)
      },
      {
        path:'almacen/movimientos',
        loadComponent:() => import('./ui/administrador/almacen/movimientosInventario/inventorymovementslist/inventorymovementslist').then(c=>c.Inventorymovementslist)
      },
      {
        path:'almacen/crearmovimiento',
        loadComponent:() => import('./ui/administrador/almacen/movimientosInventario/createinventorymovements/createinventorymovements').then(c=>c.Createinventorymovements)
      },
      {
        path:'almacen/listaexistencias',
        loadComponent:() => import('./ui/administrador/almacen/existencias/existenceslist/existenceslist').then(c=>c.Existenceslist)
      },
      {
        path: 'almacen/existencia',
        loadComponent:() => import('./ui/administrador/almacen/existencias/viewexistence/viewexistence').then(c=>c.Viewexistence)
      },
      {
        path:'configuraciones',
        loadComponent:() => import('./ui/administrador/configuraciones/configuracionesmenu/configuracionesmenu').then(c=>c.Configuracionesmenu)
      },
      {
        path:'configuraciones/series',
        loadComponent:() => import('./ui/administrador/configuraciones/configuracionseries/configuracionseries').then(c=>c.Configuracionseries)
      }

    ]
  }

];
