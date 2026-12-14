<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use App\Models\MovimientosInventario;
use App\Models\MovimientoInventarioDetalle;
use App\Models\Almacenes;
use App\Models\Existencias;
use App\Helpers\ResponseHelper;

class MovimientosInventarioController extends Controller
{
    //Obtener todos los movimientos de inventario
    public function ObtenerMovimientos()
    {
        try {
            $movimientos = MovimientosInventario::with([
                'empresa',
                'almacen.sucursal'
            ])
                ->orderBy('FechaRegistro', 'desc')
                ->orderBy('IDMovimientoInventario', 'desc')
                ->get();

            return ResponseHelper::success(
                $movimientos,
                'Movimientos de inventario obtenidos correctamente'
            );
        } catch (\Throwable $e) {
            return responseHelper::error('Error al obtener los movimientos: ' . $e->getMessage(), 500);
        }
    }

    //Obtener un movimiento de inventario
    public function VerMovimiento($id)
    {
        try {
            $movimiento = MovimientosInventario::with([
                'empresa.domicilio',
                'almacen.sucursal',
                'detalle.producto.unidadMedida',
            ])->find($id);

            if (!$movimiento) {
                return ResponseHelper::error('El movimiento de inventario no existe', 404);
            }

            return ResponseHelper::success($movimiento, 'movimiento de inventario obtenido correctamente');
        } catch (\Throwable $e) {
            return ResponseHelper::error('Error al consultar el movimiento: ' . $e->getMessage(), 500);
        }
    }

    // Registrar un movimiento de inventario
    public function CrearMovimiento(Request $request)
    {
        // Normalizar el tipo para aceptar Entrada, ENTRADA o entrada
        $tipoMovimiento = ucfirst(
            strtolower(trim((string) $request->TipoMovimiento))
        );

        $request->merge([
            'TipoMovimiento' => $tipoMovimiento,
        ]);

        $validator = Validator::make($request->all(), [
            'Serie' => 'required|string|max:20',
            'Folio' => 'required|integer|min:1',

            'IDEmpresa' => 'required|integer|exists:empresas,IDEmpresa',
            'IDAlmacen' => 'required|integer|exists:almacenes,IDAlmacen',
            'FechaRegistro' => 'required|date',
            'TipoMovimiento' => 'required|in:Entrada,Salida',
            'Notas' => 'nullable|string',
            'detalle' => 'required|array|min:1',
            'detalle.*.IDProducto' => 'required|integer|exists:productos,IDProducto',
            'detalle.*.Cantidad' => 'required|numeric|gt:0',
        ]);

        if ($validator->fails()) {
            return ResponseHelper::error(
                $validator->errors(),
                422
            );
        }

        try {
            return DB::transaction(function () use ($request) {

                // Validar que no exista la misma serie y folio
                $duplicado = MovimientosInventario::where(
                    'Serie',
                    $request->Serie
                )
                    ->where('Folio', $request->Folio)
                    ->lockForUpdate()
                    ->exists();

                if ($duplicado) {
                    return ResponseHelper::error(
                        'Ya existe un movimiento con esa serie y folio',
                        422
                    );
                }

                // Bloquear el almacén seleccionado
                $almacen = Almacenes::where(
                    'IDAlmacen',
                    $request->IDAlmacen
                )
                    ->lockForUpdate()
                    ->first();

                if (!$almacen) {
                    return ResponseHelper::error(
                        'No se encontró el almacén seleccionado',
                        404
                    );
                }

                // Validar que el almacén pertenezca a la empresa
                if ((int) $almacen->IDEmpresa !== (int) $request->IDEmpresa) {
                    return ResponseHelper::error(
                        'El almacén no pertenece a la empresa seleccionada',
                        422
                    );
                }

                // Evitar productos duplicados en el mismo movimiento
                $productos = collect($request->detalle)->pluck('IDProducto');

                if ($productos->count() !== $productos->unique()->count()) {
                    return ResponseHelper::error(
                        'No puedes agregar el mismo producto más de una vez',
                        422
                    );
                }

                // Validar existencias antes de registrar una salida
                if ($request->TipoMovimiento === 'Salida') {
                    foreach ($request->detalle as $detalle) {

                        $existencia = Existencias::where(
                            'IDAlmacen',
                            $request->IDAlmacen
                        )
                            ->where('IDProducto', $detalle['IDProducto'])
                            ->lockForUpdate()
                            ->first();

                        if (
                            !$existencia ||
                            (float) $existencia->Existencia <
                            (float) $detalle['Cantidad']
                        ) {
                            return ResponseHelper::error(
                                'Existencias insuficientes para el producto ID ' .
                                    $detalle['IDProducto'],
                                422
                            );
                        }
                    }
                }

                // Crear el encabezado
                $movimiento = MovimientosInventario::create([
                    'Serie' => $request->Serie,
                    'Folio' => $request->Folio,
                    'IDEmpresa' => $almacen->IDEmpresa,
                    'IDAlmacen' => $request->IDAlmacen,
                    'FechaRegistro' => $request->FechaRegistro,
                    'TipoMovimiento' => $request->TipoMovimiento,
                    'Notas' => $request->Notas,
                    'Estado' => 'Registrado',
                ]);

                foreach ($request->detalle as $detalle) {

                    $cantidad = (float) $detalle['Cantidad'];

                    // Guardar el detalle del movimiento
                    MovimientoInventarioDetalle::create([
                        'IDMovimientoInventario' =>
                        $movimiento->IDMovimientoInventario,
                        'IDProducto' => $detalle['IDProducto'],
                        'Cantidad' => $cantidad,
                    ]);

                    // Buscar existencias del producto en el almacén
                    $existencia = Existencias::where(
                        'IDAlmacen',
                        $request->IDAlmacen
                    )
                        ->where('IDProducto', $detalle['IDProducto'])
                        ->lockForUpdate()
                        ->first();

                    // Crear el registro si aún no existe
                    if (!$existencia) {
                        $existencia = new Existencias([
                            'IDAlmacen' => $request->IDAlmacen,
                            'IDProducto' => $detalle['IDProducto'],
                            'Existencia' => 0,
                        ]);
                    }

                    // Entrada: aumentar existencias
                    if ($request->TipoMovimiento === 'Entrada') {
                        $existencia->Existencia =
                            (float) $existencia->Existencia + $cantidad;
                    }

                    // Salida: disminuir existencias
                    if ($request->TipoMovimiento === 'Salida') {
                        $existencia->Existencia =
                            (float) $existencia->Existencia - $cantidad;
                    }

                    // Actualizar únicamente la fecha de actualización
                    // No modificar CostoPromedio ni UltimoCosto
                    $existencia->UltimaActualizacion = now();
                    $existencia->save();
                }

                return ResponseHelper::success(
                    $movimiento->load([
                        'empresa',
                        'almacen',
                        'detalle.producto',
                    ]),
                    'Movimiento de inventario registrado correctamente'
                );
            });
        } catch (\Throwable $e) {
            return ResponseHelper::error(
                'Error al registrar el movimiento: ' . $e->getMessage(),
                500
            );
        }
    }

    // Revertir las cantidades de un movimiento
    private function RevertirMovimientos(
        MovimientosInventario $movimiento
    ) {
        // Bloquear el almacén
        $almacen = Almacenes::where(
            'IDAlmacen',
            $movimiento->IDAlmacen
        )
            ->lockForUpdate()
            ->firstOrFail();

        // Validar que el almacén pertenezca a la empresa
        if ((int) $almacen->IDEmpresa !== (int) $movimiento->IDEmpresa) {
            throw new \Exception(
                'El almacén ya no pertenece a la empresa del movimiento.'
            );
        }

        // Recorrer los productos del movimiento
        foreach (
            $movimiento->detalle()
                ->orderByDesc('IDMovimiento')
                ->lockForUpdate()
                ->get() as $detalle
        ) {

            $existencia = Existencias::where(
                'IDProducto',
                $detalle->IDProducto
            )
                ->where('IDAlmacen', $movimiento->IDAlmacen)
                ->lockForUpdate()
                ->first();

            // Crear registro si no existe
            if (!$existencia) {
                $existencia = new Existencias([
                    'IDAlmacen' => $movimiento->IDAlmacen,
                    'IDProducto' => $detalle->IDProducto,
                    'Existencia' => 0,
                ]);
            }

            $cantidad = (float) $detalle->Cantidad;

            // Si fue entrada, al cancelar se resta
            if ($movimiento->TipoMovimiento === 'Entrada') {

                if ((float) $existencia->Existencia < $cantidad) {
                    throw new \Exception(
                        'No hay existencias suficientes para cancelar la entrada del producto ID ' .
                            $detalle->IDProducto
                    );
                }

                $existencia->Existencia =
                    (float) $existencia->Existencia - $cantidad;
            }

            // Si fue salida, al cancelar se devuelve la cantidad
            if ($movimiento->TipoMovimiento === 'Salida') {
                $existencia->Existencia =
                    (float) $existencia->Existencia + $cantidad;
            }

            // No modificar costos
            $existencia->UltimaActualizacion = now();
            $existencia->save();
        }
    }

    // Cancelar un movimiento de inventario
    public function CancelarMovimiento($id)
    {
        try {
            DB::transaction(function () use ($id) {

                // Bloquear el movimiento
                $movimiento = MovimientosInventario::where(
                    'IDMovimientoInventario',
                    $id
                )
                    ->lockForUpdate()
                    ->firstOrFail();

                if (strtolower($movimiento->Estado) === 'cancelado') {
                    throw new \Exception(
                        'El movimiento ya está cancelado.'
                    );
                }

                // Revertir las cantidades
                $this->RevertirMovimientos($movimiento);

                // Actualizar estado
                $movimiento->update([
                    'Estado' => 'Cancelado',
                ]);
            });

            $movimiento = MovimientosInventario::with('detalle')
                ->findOrFail($id);

            return ResponseHelper::success(
                $movimiento,
                'Movimiento de inventario cancelado correctamente'
            );
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return ResponseHelper::error(
                'Movimiento de inventario no encontrado',
                404
            );
        } catch (\Throwable $e) {
            return ResponseHelper::error(
                $e->getMessage(),
                400
            );
        }
    }

    // Eliminar movimiento únicamente si está cancelado
    public function EliminarMovimiento($id)
    {
        try {
            DB::transaction(function () use ($id) {

                $movimiento = MovimientosInventario::where(
                    'IDMovimientoInventario',
                    $id
                )
                    ->lockForUpdate()
                    ->firstOrFail();

                if (strtolower($movimiento->Estado) !== 'cancelado') {
                    throw new \Exception(
                        'Solo se puede eliminar el movimiento si está cancelado.'
                    );
                }

                // Eliminar primero el detalle
                MovimientoInventarioDetalle::where(
                    'IDMovimientoInventario',
                    $movimiento->IDMovimientoInventario
                )->delete();

                // Eliminar encabezado
                $movimiento->delete();
            });

            return ResponseHelper::success(
                null,
                'Movimiento de inventario eliminado correctamente'
            );
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return ResponseHelper::error(
                'Movimiento de inventario no encontrado',
                404
            );
        } catch (\Throwable $e) {
            return ResponseHelper::error(
                'Error al eliminar el movimiento: ' . $e->getMessage(),
                400
            );
        }
    }
}
