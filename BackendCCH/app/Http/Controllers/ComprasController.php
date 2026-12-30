<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Compras;
use App\Models\ConfiguracionSeries;
use App\Models\CompraDetalle;
use App\Models\Existencias;
use App\Helpers\ResponseHelper;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use App\Models\CostoProductoEmpresa;
use App\Models\Almacenes;


class ComprasController extends Controller
{
    //Obtener Compras
    public function ObtenerCompras()
    {
        $compras = Compras::with(['proveedor', 'detalle.almacen.empresa'])
            ->orderByDesc('FechaRegistro')
            ->orderByDesc('IDCompra')
            ->get();

        // Agregar la empresa que realizó la compra, obtenida desde el primer almacén       .
        $compras->each(function ($compra) {
            $empresa = $compra->detalle->first()?->almacen?->empresa;

            $compra->setAttribute('empresa', $empresa ? [
                'IDEmpresa' => $empresa->IDEmpresa,
                'Folio' => $empresa->Folio,
                'Nombre' => $empresa->Nombre,
            ] : null);

            // El detalle no se necesita en la lista.
            $compra->unsetRelation('detalle');
        });

        return ResponseHelper::success($compras, 'Compras obtenidas correctamente');
    }


    //Ver Compra
    public function VerCompra($id)
    {
        $compra = Compras::with([
            'proveedor.domicilio',
            'detalle.producto.unidadMedida',
            'detalle.almacen.empresa.domicilio'
        ])->findOrFail($id);

        // Obtener la empresa emisora desde el primer almacén.
        $primerMovimiento = $compra->detalle->first();

        $empresa = $primerMovimiento?->almacen?->empresa;

        // Verificar que todos los almacenes pertenezcan a la misma empresa.
        $empresasCompra = $compra->detalle
            ->map(fn($d) => $d->almacen?->IDEmpresa)
            ->filter()
            ->unique();

        if ($empresasCompra->count() > 1) {
            return ResponseHelper::error(
                'La compra contiene almacenes de diferentes empresas.',
                400
            );
        }

        $compraFormateada = [
            'IDCompra' => $compra->IDCompra,
            'Serie' => $compra->Serie,
            'Folio' => $compra->Folio,
            'IDProveedor' => $compra->IDProveedor,
            'FechaRegistro' => $compra->FechaRegistro,
            'Concepto' => $compra->Concepto,
            'TotalProductos' => (float) $compra->TotalProductos,
            'Subtotal' => (float) $compra->Subtotal,
            'Descuentos' => (float) $compra->Descuentos,
            'Impuestos' => (float) $compra->Impuestos,
            'Total' => (float) $compra->Total,
            'Estado' => $compra->Estado,
            'ProductoPendiente' => $compra->ProductoPendiente,

            // Empresa emisora
            'empresa' => $empresa ? [
                'IDEmpresa' => $empresa->IDEmpresa,
                'Folio' => $empresa->Folio,
                'Nombre' => $empresa->Nombre,
                'RFC' => $empresa->RFC,
                'domicilio' => $empresa->domicilio ? [
                    'IDDomicilio' => $empresa->domicilio->IDDomicilio,
                    'Pais' => $empresa->domicilio->Pais,
                    'CodigoPostal' => $empresa->domicilio->CodigoPostal,
                    'Estado' => $empresa->domicilio->Estado,
                    'Municipio' => $empresa->domicilio->Municipio,
                    'Ciudad' => $empresa->domicilio->Ciudad,
                    'Colonia' => $empresa->domicilio->Colonia,
                    'Calle' => $empresa->domicilio->Calle,
                    'NumInterior' => $empresa->domicilio->NumInterior,
                    'NumExterior' => $empresa->domicilio->NumExterior,
                ] : null,
            ] : null,

            // Proveedor receptor
            'proveedor' => $compra->proveedor ? [
                'IDProveedor' => $compra->proveedor->IDProveedor,
                'Codigo' => $compra->proveedor->Codigo,
                'Nombre' => $compra->proveedor->Nombre,
                'RFC' => $compra->proveedor->RFC,
                'domicilio' => $compra->proveedor->domicilio ? [
                    'IDDomicilio' => $compra->proveedor->domicilio->IDDomicilio,
                    'Pais' => $compra->proveedor->domicilio->Pais,
                    'CodigoPostal' => $compra->proveedor->domicilio->CodigoPostal,
                    'Estado' => $compra->proveedor->domicilio->Estado,
                    'Municipio' => $compra->proveedor->domicilio->Municipio,
                    'Ciudad' => $compra->proveedor->domicilio->Ciudad,
                    'Colonia' => $compra->proveedor->domicilio->Colonia,
                    'Calle' => $compra->proveedor->domicilio->Calle,
                    'NumInterior' => $compra->proveedor->domicilio->NumInterior,
                    'NumExterior' => $compra->proveedor->domicilio->NumExterior,
                ] : null,
            ] : null,

            // Movimientos
            'movimientos' => $compra->detalle->map(fn($d) => [
                'IDMovimiento' => $d->IDMovimiento,
                'IDProducto' => $d->IDProducto,
                'IDAlmacen' => $d->IDAlmacen,
                'CodigoProducto' => $d->producto?->Codigo,
                'NombreProducto' => $d->producto?->Nombre,
                'UnidadMedidaProducto' => $d->producto?->unidadMedida?->Nombre,
                'CodigoAlmacen' => $d->almacen?->Codigo,
                'NombreAlmacen' => $d->almacen?->Nombre,
                'Cantidad' => (float) $d->Cantidad,
                'Precio' => (float) $d->Precio,
                'DescuentoPorcentaje' => (float) $d->DescuentoPorcentaje,
                'TasaIVA' => (float) $d->TasaIVA,
                'Neto' => (float) $d->Neto,
                'Descuento' => (float) $d->Descuento,
                'IVA' => (float) $d->IVA,
                'Total' => (float) $d->Total,
            ])->values(),
        ];

        return ResponseHelper::success(
            $compraFormateada,
            'Detalles de compra obtenidos correctamente'
        );
    }


    // Actualizar costos generales por producto y empresa
    private function ActualizarCostoEmpresa(
        int $IDProducto,
        int $IDAlmacen,
        float $cantidadCompra,
        float $costoUnitario
    ) {
        // Obtener la empresa del almacén seleccionado.
        $almacen = Almacenes::findOrFail($IDAlmacen);

        $IDEmpresa = $almacen->IDEmpresa;

        // Bloquear el producto para evitar actualizaciones simultáneas.
        DB::table('productos')
            ->where('IDProducto', $IDProducto)
            ->lockForUpdate()
            ->first();

        // Bloquear las existencias del producto en todos los almacenes
        // pertenecientes a la misma empresa.
        $existenciasEmpresa = Existencias::where('IDProducto', $IDProducto)
            ->whereHas('almacen', function ($query) use ($IDEmpresa) {
                $query->where('IDEmpresa', $IDEmpresa);
            })
            ->lockForUpdate()
            ->get();

        // Calcular la cantidad total antes de agregar la compra.
        $cantidadActual = (float) $existenciasEmpresa->sum('Existencia');

        // Obtener o crear el registro de costos de la empresa.
        $costo = CostoProductoEmpresa::where('IDProducto', $IDProducto)
            ->where('IDEmpresa', $IDEmpresa)
            ->lockForUpdate()
            ->first();

        if (!$costo) {
            $costo = new CostoProductoEmpresa([
                'IDProducto' => $IDProducto,
                'IDEmpresa' => $IDEmpresa,
                'CostoPromedio' => 0,
                'UltimoCosto' => 0,
            ]);
        }

        $costoPromedioActual = (float) $costo->CostoPromedio;

        $nuevaCantidad = $cantidadActual + $cantidadCompra;

        // Calcular costo promedio ponderado de toda la empresa.
        $nuevoCostoPromedio = $nuevaCantidad > 0
            ? (
                ($cantidadActual * $costoPromedioActual)
                + ($cantidadCompra * $costoUnitario)
            ) / $nuevaCantidad
            : 0;

        $costo->CostoPromedio = round($nuevoCostoPromedio, 4);
        $costo->UltimoCosto = round($costoUnitario, 4);
        $costo->UltimaActualizacion = now();

        $costo->save();
    }


    // Usa el importe del descuento o lo calcula con el porcentaje.
    private function CalcularDescuento(array $m, float $neto): float
    {
        $descuento = isset($m['Descuento'])
            ? round((float) $m['Descuento'], 2)
            : round($neto * (($m['DescuentoPorcentaje'] ?? 0) / 100), 2);

        if ($descuento > $neto) {
            throw new \Exception('El descuento no puede ser mayor al importe del producto.');
        }

        return $descuento;
    }


    //Registrar Compra
    public function CrearCompra(Request $request)
    {
        $validator = Validator::make(
            $request->all(),
            [
                //Compras

                'Serie' => ['nullable', 'string', 'max:10', 'regex:/^[A-Za-z0-9]+$/'],
                'Folio' => 'required|string|max:255',
                'IDProveedor' => 'required|integer',
                'Concepto' => 'required|string|max:255',
                'IDBorrador' => 'nullable|integer',

                //movimientos
                'movimientos' => 'required|array|min:1',
                'movimientos.*.IDProducto' => 'required|integer|exists:productos,IDProducto',
                'movimientos.*.IDAlmacen' => 'required|integer|exists:almacenes,IDAlmacen',
                'movimientos.*.Cantidad' => 'required|numeric|gt:0',
                'movimientos.*.Precio' => 'required|numeric|min:0',
                'movimientos.*.DescuentoPorcentaje' => 'nullable|numeric|min:0|max:100',
                'movimientos.*.Descuento' => 'nullable|numeric|min:0',
                'movimientos.*.TasaIVA' => 'nullable|numeric|min:0|max:1',
            ]
        );

        if ($validator->fails()) {
            return ResponseHelper::error($validator->errors()->first(), 400);
        }

        $config = ConfiguracionSeries::where('Modulo', 'compras')->firstOrFail();

        if (!$config->SerieAutomatica && !$request->filled('Serie')) {
            return ResponseHelper::error('La serie es requerida', 400);
        }

        $serie = $config->ObtenerSerie($request->input('Serie'));

        //El folio no se repite con el mismo proveedor
        $duplicada = Compras::where('Folio', $request->input('Folio'))
            ->where('Serie', $serie)
            ->where('IDProveedor', $request->input('IDProveedor'))
            ->where('IDCompra', '!=', $request->input('IDBorrador') ?? 0)
            ->exists();

        if ($duplicada) {
            return ResponseHelper::error('Ese folio ya está registrado con este proveedor', 400);
        }

        try {
            $compra = DB::transaction(function () use ($request, $serie) {
                // Si viene de un borrador, se reemplaza por la compra registrada.
                if ($request->filled('IDBorrador')) {
                    $borrador = Compras::where('IDCompra', $request->input('IDBorrador'))
                        ->where('Estado', 'borrador')
                        ->lockForUpdate()
                        ->first();

                    if (!$borrador) {
                        throw new \Exception('El borrador ya no está disponible.');
                    }

                    CompraDetalle::where('IDCompra', $borrador->IDCompra)->delete();
                    $borrador->delete();
                }

                $compra = Compras::create([
                    'Serie' => $serie,
                    'Folio' => $request->input('Folio'),
                    'IDProveedor' => $request->input('IDProveedor'),
                    'FechaRegistro' => now()->toDateString(),
                    'Concepto' => $request->input('Concepto'),
                    'Estado' => 'Registrada',
                ]);

                $totalProductos = 0;
                $subtotal = 0;
                $descuentos = 0;
                $impuestos = 0;

                foreach ($request->input('movimientos') as $m) {
                    $tasa = $m['TasaIVA'] ?? 0.16;
                    $pct = $m['DescuentoPorcentaje'] ?? 0;

                    //Calculo de neto, descuento e IVA
                    $neto = round($m['Cantidad'] * $m['Precio'], 2);
                    $descuento = $this->CalcularDescuento($m, $neto);
                    $iva = round(($neto - $descuento) * $tasa, 2);

                    CompraDetalle::create([
                        'IDCompra' => $compra->IDCompra,
                        'IDProducto' => $m['IDProducto'],
                        'IDAlmacen' => $m['IDAlmacen'],
                        'Cantidad' => $m['Cantidad'],
                        'Precio' => $m['Precio'],
                        'DescuentoPorcentaje' => $pct,
                        'TasaIVA' => $tasa,
                        'Neto' => $neto,
                        'Descuento' => $descuento,
                        'IVA' => $iva,
                        'Total' => $neto - $descuento + $iva,
                    ]);


                    // Costo real por unidad con descuento y sin IVA.
                    $costoUnitario = ($neto - $descuento) / $m['Cantidad'];

                    // Actualizar costo promedio y último costo por empresa.
                    $this->ActualizarCostoEmpresa(
                        (int) $m['IDProducto'],
                        (int) $m['IDAlmacen'],
                        (float) $m['Cantidad'],
                        (float) $costoUnitario
                    );

                    // Buscar existencia del producto en el almacén.
                    $existencia = Existencias::where('IDAlmacen', $m['IDAlmacen'])
                        ->where('IDProducto', $m['IDProducto'])
                        ->lockForUpdate()
                        ->first();

                    if (!$existencia) {
                        $existencia = new Existencias([
                            'IDAlmacen' => $m['IDAlmacen'],
                            'IDProducto' => $m['IDProducto'],
                            'Existencia' => 0,
                        ]);
                    }

                    // Incrementar únicamente las unidades del almacén.
                    $existencia->Existencia =
                        (float) $existencia->Existencia + (float) $m['Cantidad'];

                    $existencia->UltimaActualizacion = now();
                    $existencia->save();

                    $totalProductos += $m['Cantidad'];
                    $subtotal += $neto;
                    $descuentos += $descuento;
                    $impuestos += $iva;
                }

                $compra->update([
                    'TotalProductos' => $totalProductos,
                    'Subtotal' => $subtotal,
                    'Descuentos' => $descuentos,
                    'Impuestos' => $impuestos,
                    'Total' => $subtotal - $descuentos + $impuestos,
                ]);

                return $compra;
            });

            $compra->load('detalle');

            return ResponseHelper::success($compra, 'Compra registrada exitosamente', 201);
        } catch (\Exception $e) {
            return ResponseHelper::error('Error al registrar la compra: ' . $e->getMessage(), 500);
        }
    }


    // Revertir movimiento de compra
    private function RevertirMovimientos(Compras $compra)
    {
        foreach ($compra->detalle()->orderByDesc('IDMovimiento')->get() as $d) {

            // Obtener la empresa correspondiente al almacén.
            $almacen = Almacenes::where('IDAlmacen', $d->IDAlmacen)
                ->lockForUpdate()
                ->firstOrFail();

            $IDEmpresa = $almacen->IDEmpresa;

            // Buscar la existencia del producto en el almacén.
            $existencia = Existencias::where('IDProducto', $d->IDProducto)
                ->where('IDAlmacen', $d->IDAlmacen)
                ->lockForUpdate()
                ->first();

            // Comprobar que exista el registro.
            if (!$existencia) {
                throw new \Exception(
                    'No existe el registro de existencias del producto en el almacén.'
                );
            }

            // Comprobar que el almacén tenga suficiente cantidad.
            if ((float) $existencia->Existencia < (float) $d->Cantidad) {
                throw new \Exception(
                    'La existencia actual no alcanza para modificar o cancelar la compra.'
                );
            }

            // Obtener el costo general del producto y empresa.
            $costo = CostoProductoEmpresa::where('IDProducto', $d->IDProducto)
                ->where('IDEmpresa', $IDEmpresa)
                ->lockForUpdate()
                ->first();

            if (!$costo) {
                throw new \Exception(
                    'No se encontró el costo del producto para la empresa seleccionada.'
                );
            }

            // Obtener la existencia total de la empresa antes de revertir.
            $cantidadActualEmpresa = (float) Existencias::where(
                'IDProducto',
                $d->IDProducto
            )
                ->whereHas('almacen', function ($query) use ($IDEmpresa) {
                    $query->where('IDEmpresa', $IDEmpresa);
                })
                ->sum('Existencia');

            // Calcular el costo unitario de la compra.
            $costoUnitario = $d->Cantidad > 0
                ? ((float) $d->Neto - (float) $d->Descuento) / (float) $d->Cantidad
                : 0;

            // Revertir la cantidad del almacén.
            $existencia->Existencia =
                (float) $existencia->Existencia - (float) $d->Cantidad;

            $existencia->UltimaActualizacion = now();
            $existencia->save();

            // Calcular la existencia total después de revertir.
            $nuevaCantidadEmpresa = $cantidadActualEmpresa - (float) $d->Cantidad;

            // Revertir el costo promedio general de la empresa.
            $costoPromedioActual = (float) $costo->CostoPromedio;

            if ($nuevaCantidadEmpresa > 0) {

                $nuevoCostoPromedio = (
                    ($cantidadActualEmpresa * $costoPromedioActual)
                    - ((float) $d->Cantidad * $costoUnitario)
                ) / $nuevaCantidadEmpresa;

                $costo->CostoPromedio = round($nuevoCostoPromedio, 4);
            } else {

                $costo->CostoPromedio = 0;
            }

            // Buscar la compra válida más reciente, sin importar el almacén.
            // Se excluye la compra que estamos revirtiendo.
            $ultimaCompra = DB::table('compra_detalle')
                ->join(
                    'compras',
                    'compra_detalle.IDCompra',
                    '=',
                    'compras.IDCompra'
                )
                ->join(
                    'almacenes',
                    'compra_detalle.IDAlmacen',
                    '=',
                    'almacenes.IDAlmacen'
                )
                ->where('compra_detalle.IDProducto', $d->IDProducto)
                ->where('almacenes.IDEmpresa', $IDEmpresa)
                ->where('compras.IDCompra', '!=', $compra->IDCompra)
                ->whereRaw('LOWER(compras.Estado) = ?', ['registrada'])
                ->where('compra_detalle.Cantidad', '>', 0)
                ->orderByDesc('compras.FechaRegistro')
                ->orderByDesc('compras.IDCompra')
                ->orderByDesc('compra_detalle.IDMovimiento')
                ->select(
                    'compra_detalle.Neto',
                    'compra_detalle.Descuento',
                    'compra_detalle.Cantidad'
                )
                ->first();

            // Actualizar último costo.
            $costo->UltimoCosto = $ultimaCompra
                ? round(
                    (
                        (float) $ultimaCompra->Neto
                        - (float) $ultimaCompra->Descuento
                    ) / (float) $ultimaCompra->Cantidad,
                    4
                )
                : 0;

            $costo->UltimaActualizacion = now();
            $costo->save();
        }
    }


    //crea los movimientos, actualiza las existencias, calcula costos y actualiza totales de la compra.
    private function AplicarMovimientos(Compras $compra, array $movimientos, bool $afectaInventario = true)
    {
        $totalProductos = 0;
        $subtotal = 0;
        $descuentos = 0;
        $impuestos = 0;

        foreach ($movimientos as $m) {
            $tasa = $m['TasaIVA'] ?? 0.16;
            $pct = $m['DescuentoPorcentaje'] ?? 0;

            $neto = round($m['Cantidad'] * $m['Precio'], 2);
            $descuento = $this->CalcularDescuento($m, $neto);
            $iva = round(($neto - $descuento) * $tasa, 2);

            CompraDetalle::create([
                'IDCompra' => $compra->IDCompra,
                'IDProducto' => $m['IDProducto'],
                'IDAlmacen' => $m['IDAlmacen'],
                'Cantidad' => $m['Cantidad'],
                'Precio' => $m['Precio'],
                'DescuentoPorcentaje' => $pct,
                'TasaIVA' => $tasa,
                'Neto' => $neto,
                'Descuento' => $descuento,
                'IVA' => $iva,
                'Total' => $neto - $descuento + $iva,
            ]);

            // Un borrador no afecta existencias ni costos.
            if ($afectaInventario) {
                // Costo real por unidad con descuento y sin IVA.
                $costoUnitario = ($neto - $descuento) / $m['Cantidad'];

                // Actualizar costo promedio y último costo por empresa.
                $this->ActualizarCostoEmpresa(
                    (int) $m['IDProducto'],
                    (int) $m['IDAlmacen'],
                    (float) $m['Cantidad'],
                    (float) $costoUnitario
                );

                // Buscar existencia del producto en el almacén.
                $existencia = Existencias::where('IDAlmacen', $m['IDAlmacen'])
                    ->where('IDProducto', $m['IDProducto'])
                    ->lockForUpdate()
                    ->first();

                if (!$existencia) {
                    $existencia = new Existencias([
                        'IDAlmacen' => $m['IDAlmacen'],
                        'IDProducto' => $m['IDProducto'],
                        'Existencia' => 0,
                    ]);
                }

                // Incrementar únicamente las unidades del almacén.
                $existencia->Existencia =
                    (float) $existencia->Existencia + (float) $m['Cantidad'];

                $existencia->UltimaActualizacion = now();
                $existencia->save();
            }

            $totalProductos += $m['Cantidad'];
            $subtotal += $neto;
            $descuentos += $descuento;
            $impuestos += $iva;
        }

        $compra->update([
            'TotalProductos' => $totalProductos,
            'Subtotal' => $subtotal,
            'Descuentos' => $descuentos,
            'Impuestos' => $impuestos,
            'Total' => $subtotal - $descuentos + $impuestos,
        ]);
    }

    //Guardar borrador (no afecta existencias ni costos)
    public function GuardarBorrador(Request $request, $id = null)
    {
        $compra = $id ? Compras::find($id) : new Compras();

        if (!$compra) {
            return ResponseHelper::error('Borrador no encontrado', 404);
        }

        if ($id && strtolower($compra->Estado) !== 'borrador') {
            return ResponseHelper::error('La compra ya no es un borrador', 400);
        }

        $validator = Validator::make($request->all(), [
            'Serie' => 'nullable|string|max:10',
            'Folio' => 'nullable|string|max:255',
            'IDProveedor' => 'nullable|integer|exists:proveedores,IDProveedor',
            'Concepto' => 'nullable|string|max:255',
            'ProductoPendiente' => 'nullable|array',

            'movimientos' => 'nullable|array',
            'movimientos.*.IDProducto' => 'required|integer|exists:productos,IDProducto',
            'movimientos.*.IDAlmacen' => 'required|integer|exists:almacenes,IDAlmacen',
            'movimientos.*.Cantidad' => 'required|numeric|gt:0',
            'movimientos.*.Precio' => 'required|numeric|min:0',
            'movimientos.*.DescuentoPorcentaje' => 'nullable|numeric|min:0|max:100',
            'movimientos.*.Descuento' => 'nullable|numeric|min:0',
            'movimientos.*.TasaIVA' => 'nullable|numeric|min:0|max:1',
        ]);

        if ($validator->fails()) {
            return ResponseHelper::error($validator->errors()->first(), 400);
        }

        //Serie y folio únicos, solo cuando ya se capturaron ambos
        if ($request->filled('Serie') && $request->filled('Folio')) {
            $duplicada = Compras::where('Folio', $request->input('Folio'))
                ->where('Serie', $request->input('Serie'))
                ->where('IDProveedor', $request->input('IDProveedor'))
                ->where('IDCompra', '!=', $id ?? 0)
                ->exists();

            if ($duplicada) {
                return ResponseHelper::error('El folio y serie ya existen en otra compra', 400);
            }
        }

        try {
            DB::transaction(function () use ($compra, $request) {
                $compra->fill([
                    'Serie' => $request->input('Serie'),
                    'Folio' => $request->input('Folio'),
                    'IDProveedor' => $request->input('IDProveedor'),
                    'FechaRegistro' => now()->toDateString(),
                    'Concepto' => $request->input('Concepto') ?? 'Compra',
                    'Estado' => 'borrador',
                    'ProductoPendiente' => $request->input('ProductoPendiente'),
                ])->save();

                CompraDetalle::where('IDCompra', $compra->IDCompra)->delete();

                $this->AplicarMovimientos($compra, $request->input('movimientos') ?? [], false);
            });

            return ResponseHelper::success($compra, 'Borrador guardado correctamente');
        } catch (\Exception $e) {
            return ResponseHelper::error('Error al guardar el borrador: ' . $e->getMessage(), 500);
        }
    }

    //Cancelar Compra
    public function CancelarCompra($id)
    {
        $compra = Compras::with('detalle')->find($id);

        if (!$compra) {
            return ResponseHelper::error('Compra no encontrada', 400);
        }

        if (strtolower($compra->Estado) === 'cancelada') {
            return ResponseHelper::error('La compra ya esta cancelada', 400);
        }

        if (strtolower($compra->Estado) === 'borrador') {
            return ResponseHelper::error('La compra todavía es un borrador', 400);
        }

        try {
            DB::transaction(function () use ($compra) {
                $this->RevertirMovimientos($compra);
                $compra->update(['Estado' => 'cancelada']);
            });

            $compra->load('detalle');

            return ResponseHelper::success($compra, 'Compra cancelada correctamente');
        } catch (\Exception $e) {
            return ResponseHelper::error($e->getMessage(), 400);
        }
    }

    //Actualizar Compra (encabezado y movimientos)
    public function ActualizarCompra(Request $request, $id)
    {
        $compra = Compras::find($id);

        if (!$compra) {
            return ResponseHelper::error('Compra no encontrada', 404);
        }

        if (strtolower($compra->Estado) === 'cancelada') {
            return ResponseHelper::error('No se puede modificar una compra cancelada', 400);
        }

        if (strtolower($compra->Estado) === 'borrador') {
            return ResponseHelper::error('La compra todavía es un borrador', 400);
        }

        $validator = Validator::make($request->all(), [
            'Serie' => 'required|string|max:255',
            'Folio' => 'required|string|max:255',
            'IDProveedor' => 'required|integer',
            'FechaRegistro' => 'required|date',
            'Concepto' => 'required|string|max:255',

            'movimientos' => 'required|array|min:1',
            'movimientos.*.IDProducto' => 'required|integer|exists:productos,IDProducto',
            'movimientos.*.IDAlmacen' => 'required|integer|exists:almacenes,IDAlmacen',
            'movimientos.*.Cantidad' => 'required|numeric|gt:0',
            'movimientos.*.Precio' => 'required|numeric|min:0',
            'movimientos.*.DescuentoPorcentaje' => 'nullable|numeric|min:0|max:100',
            'movimientos.*.Descuento' => 'nullable|numeric|min:0',
            'movimientos.*.TasaIVA' => 'nullable|numeric|min:0|max:1',
        ]);

        if ($validator->fails()) {
            return ResponseHelper::error($validator->errors()->first(), 400);
        }

        //Serie y folio únicos, ignorando esta misma compra
        $duplicada = Compras::where('Folio', $request->input('Folio'))
            ->where('Serie', $request->input('Serie'))
            ->where('IDProveedor', $request->input('IDProveedor'))
            ->where('IDCompra', '!=', $compra->IDCompra)
            ->exists();

        if ($duplicada) {
            return ResponseHelper::error('El folio y serie ya existen en otra compra', 400);
        }

        try {
            DB::transaction(function () use ($compra, $request) {
                $this->RevertirMovimientos($compra);

                CompraDetalle::where('IDCompra', $compra->IDCompra)->delete();

                $compra->update($request->only([
                    'Serie',
                    'Folio',
                    'IDProveedor',
                    'FechaRegistro',
                    'Concepto',
                ]));

                $this->AplicarMovimientos($compra, $request->input('movimientos'));
            });

            $compra->load('detalle');

            return ResponseHelper::success($compra, 'Compra actualizada correctamente');
        } catch (\Exception $e) {
            return ResponseHelper::error($e->getMessage(), 400);
        }
    }

    //Eliminar Compra en caso de estar cancelada o ser borrador
    public function EliminarCompra($id)
    {
        $compra = Compras::find($id);

        if (!$compra) {
            return ResponseHelper::error('Compra no encontrada', 404);
        }

        if (!in_array(strtolower($compra->Estado), ['cancelada', 'borrador'])) {
            return ResponseHelper::error('Solo se pueden eliminar compras canceladas o borradores.', 400);
        }

        try {
            DB::transaction(function () use ($compra) {
                CompraDetalle::where('IDCompra', $compra->IDCompra)->delete();
                $compra->delete();
            });

            return ResponseHelper::success(null, 'Compra eliminada correctamente');
        } catch (\Exception $e) {
            return ResponseHelper::error('Error al eliminar la compra: ' . $e->getMessage(), 500);
        }
    }

    //Historial de costos de un producto por empresa
    public function HistorialCostos(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'IDProducto' => 'required|integer|exists:productos,IDProducto',
            'IDEmpresa' => 'required|integer|exists:empresas,IDEmpresa',
        ]);

        if ($validator->fails()) {
            return ResponseHelper::error($validator->errors()->first(), 400);
        }

        $historial = DB::table('compra_detalle')
            ->join('compras', 'compra_detalle.IDCompra', '=', 'compras.IDCompra')
            ->join('almacenes', 'compra_detalle.IDAlmacen', '=', 'almacenes.IDAlmacen')
            ->leftJoin('proveedores', 'compras.IDProveedor', '=', 'proveedores.IDProveedor')
            ->where('compra_detalle.IDProducto', $request->input('IDProducto'))
            ->where('almacenes.IDEmpresa', $request->input('IDEmpresa'))
            ->whereRaw('LOWER(compras.Estado) = ?', ['registrada'])
            ->select(
                'compra_detalle.IDMovimiento',
                'compras.FechaRegistro',
                'compras.Serie',
                'compras.Folio',
                'proveedores.Nombre as NombreProveedor',
                'almacenes.Nombre as NombreAlmacen',
                'compra_detalle.Precio',
                'compra_detalle.DescuentoPorcentaje',
                'compra_detalle.Cantidad',
                'compra_detalle.Neto',
                'compra_detalle.Descuento'
            )
            ->orderByDesc('compras.FechaRegistro')
            ->orderByDesc('compra_detalle.IDMovimiento')
            ->get()
            ->map(function ($item) {
                $item->CostoUnitario = $item->Cantidad > 0
                    ? round(($item->Neto - $item->Descuento) / $item->Cantidad, 4)
                    : 0;

                return $item;
            });

        return ResponseHelper::success($historial, 'Historial de costos obtenido correctamente');
    }
}
