<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\EmpresasController;
use App\Http\Controllers\LineaProductosController;
use App\Http\Controllers\MarcaProductosController;
use App\Http\Controllers\UnidadMedidaController;
use App\Http\Controllers\ProductosController;
use App\Http\Controllers\DomiciliosController;
use App\Http\Controllers\ProveedoresController;
use App\Http\Controllers\DomicilioController;
use App\Http\Controllers\SucursalesController;
use App\Http\Controllers\AlmacenesController;
use App\http\Controllers\ComprasController;
use App\http\Controllers\ExistenciasController;
use App\Http\Controllers\TraspasosController;
use App\Http\Controllers\ConfiguracionSeriesController;
use App\Http\Controllers\MovimientosInventarioController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

//Empresas
Route::get('catalogs/empresas/', [EmpresasController::class, 'Obtenerempresas']);
Route::post('catalogs/crearempresa/', [EmpresasController::class, 'CrearEmpresa']);
Route::put('catalogs/actualizarempresa/{id}', [EmpresasController::class, 'ActualizarEmpresa']);
Route::delete('catalogs/eliminarempresa/{id}', [EmpresasController::class, 'EliminarEmpresa']);
Route::get('catalogs/verempresa/{id}', [EmpresasController::class, 'verEmpresa']);

//Lineas o clasificación de productos
Route::get('catalogs/lineas/', [LineaProductosController::class, 'ObtenerLineas']);
Route::post('catalogs/crearlinea/', [LineaProductosController::class, 'CrearLinea']);
Route::put('catalogs/actualizarlinea/{id}', [LineaProductosController::class, 'ActualizarLinea']);
Route::delete('catalogs/eliminarlinea/{id}', [LineaProductosController::class, 'EliminarLinea']);
Route::get('catalogs/verlinea/{id}', [LineaProductosController::class, 'verLinea']);

//Marcas de Productos
Route::get('catalogs/marcas/', [MarcaProductosController::class, 'ObtenerMarcas']);
Route::post('catalogs/crearmarca/', [MarcaProductosController::class, 'CrearMarca']);
Route::put('catalogs/actualizarmarca/{id}', [MarcaProductosController::class, 'ActualizarMarca']);
Route::delete('catalogs/eliminarmarca/{id}', [MarcaProductosController::class, 'EliminarMarca']);
Route::get('catalogs/vermarca/{id}', [MarcaProductosController::class, 'verMarca']);

//Unidades de Medida
Route::get('catalogs/umedida/', [UnidadMedidaController::class, 'ObtenerUnidades']);
Route::post('catalogs/crearunidad', [UnidadMedidaController::class, 'CrearUnidadMedida']);
Route::put('catalogs/actualizarunidad/{id}', [UnidadMedidaController::class, 'ActualizarUnidad']);
Route::delete('catalogs/eliminarunidad/{id}', [UnidadMedidaController::class, 'EliminarUnidad']);
Route::get('catalogs/verunidad/{id}', [UnidadMedidaController::class, 'VerUnidadMedida']);

//Catálogo de productos
Route::get('catalogs/productos/', [ProductosController::class, 'ObtenerProductos']);
Route::post('catalogs/registrarproducto', [ProductosController::class, 'CrearProducto']);
Route::put('catalogs/actualizarproducto/{id}', [ProductosController::class, 'ActualizarProducto']);
Route::delete('catalogs/eliminarproducto/{id}', [ProductosController::class, 'EliminarProducto']);
Route::get('catalogs/verproducto/{id}', [ProductosController::class, 'VerProducto']);

//Catalogo de Domicilios
Route::get('catalogs/domicilios/', [DomiciliosController::class, 'ObtenerDomicilios']);
Route::post('catalogs/registrardomicilio', [DomiciliosController::class, 'CrearDomicilio']);
Route::put('catalogs/actualizardomicilio/{id}', [DomiciliosController::class, 'ActualizarDomicilio']);
Route::get('catalogs/verdomicilio/{id}', [DomiciliosController::class, 'VerDomicilio']);
Route::delete('catalogs/eliminardomicilio/{id}', [DomiciliosController::class, 'EliminarDomicilio']);

//Catálogo de Proveedores
Route::get('catalogs/proveedores', [ProveedoresController::class, 'ObtenerProveedores']);
Route::post('catalogs/crearproveedor', [ProveedoresController::class, 'CrearProveedor']);
Route::put('catalogs/actualizarproveedor/{id}', [ProveedoresController::class, 'ActualizarProveedor']);
Route::get('catalogs/verproveedor/{id}', [ProveedoresController::class, 'VerProveedor']);
Route::delete('catalogs/eliminarproveedor/{id}', [ProveedoresController::class, 'EliminarProveedor']);

//Catálogo de domicilios
Route::get('catalogs/codigopostal/{cp}', [DomicilioController::class, 'buscarPorCP']);

//Sucursales
Route::get('catalogs/sucursales', [SucursalesController::class,  'ObtenerSucursales']);
Route::get('catalogs/versucursal/{id}', [SucursalesController::class, 'VerSucursal']);
Route::post('catalogs/crearsucursal', [SucursalesController::class, 'CrearSucursal']);
Route::put('catalogs/actualizarsucursal/{id}', [SucursalesController::class, 'ActualizarSucursal']);
Route::delete('catalogs/eliminarsucursal/{id}', [SucursalesController::class, 'EliminarSucursal']);

//almacenes
Route::get('catalogs/almacenes', [AlmacenesController::class, 'ObtenerAlmacenes']);
Route::get('catalogs/veralmacen/{id}', [AlmacenesController::class, 'VerAlmacen']);
Route::post('catalogs/crearalmacen', [AlmacenesController::class, 'CrearAlmacen']);
Route::put('catalogs/actualizaralmacen/{id}', [AlmacenesController::class, 'ActualizarAlmacen']);
Route::delete('catalogs/eliminaralmacen/{id}', [AlmacenesController::class, 'EliminarAlmacen']);

//Compras
Route::get('compras/obtenercompras', [ComprasController::class, 'ObtenerCompras']);
Route::get('compras/vercompra/{id}', [ComprasController::class, 'VerCompra']);
Route::post('compras/crearcompra', [ComprasController::class, 'CrearCompra']);
Route::post('compras/guardarborrador/{id?}', [ComprasController::class, 'GuardarBorrador']);
Route::put('/compras/actualizarcompra/{id}', [ComprasController::class, 'ActualizarCompra']);
Route::put('/compras/{id}/cancelar', [ComprasController::class, 'CancelarCompra']);
Route::delete('compras/eliminarcompra/{id}', [ComprasController::class, 'EliminarCompra']);

//Historial de costos
Route::get('/existencias/historialcostos', [ComprasController::class, 'HistorialCostos']);


//Existencias
Route::get('/existencias', [ExistenciasController::class, 'ObtenerExistencias']);
Route::get('/existencias/{id}', [ExistenciasController::class, 'VerExistencia']);

//Traspasos
Route::get('traspasos/obtenertraspasos', [TraspasosController::class, 'ObtenerTraspasos']);
Route::get('traspasos/vertraspaso/{id}', [TraspasosController::class, 'VerTraspaso']);
Route::post('traspasos/creartraspaso', [TraspasosController::class, 'CrearTraspaso']);
Route::put('traspasos/{id}/cancelar', [TraspasosController::class, 'CancelarTraspaso']);
Route::delete('traspasos/eliminartraspaso/{id}', [TraspasosController::class, 'EliminarTraspaso']);

//Configuración de series
Route::get('configuracion/series', [ConfiguracionSeriesController::class, 'ObtenerSeries']);
Route::put('configuracion/series', [ConfiguracionSeriesController::class, 'ActualizarSeries']);
Route::get('configuracion/series/{modulo}/folio', [ConfiguracionSeriesController::class, 'SiguienteFolio']);

//movimientos de inventario
Route::get('movimientosinv/obtenermovimientos', [MovimientosInventarioController::class, 'ObtenerMovimientos']);
Route::get('movimientosinv/vermovimiento/{id}', [MovimientosInventarioController::class, 'VerMovimiento']);
Route::post('movimientosinv/crearmovimiento', [MovimientosInventarioController::class, 'CrearMovimiento']);
Route::put('movimientosinv/{id}/cancelar', [MovimientosInventarioController::class, 'CancelarMovimiento']);
Route::delete('movimientosinv/eliminarmovimiento/{id}', [MovimientosInventarioController::class, 'EliminarMovimiento']);
