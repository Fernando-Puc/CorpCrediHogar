<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use App\Models\Traspasos;
use App\Models\TraspasoDetalle;
use App\Models\Almacenes;
use App\Models\Existencias;
use App\Helpers\ResponseHelper;

class TraspasosController extends Controller
{
    // Obtener todos los traspasos
    public function ObtenerTraspasos()
    {
        try {
            $traspasos = Traspasos::with([
                'empresa',
                'almacenOrigen',
                'almacenDestino',
            ])
                ->orderBy('FechaRegistro', 'desc')
                ->orderBy('IDTraspaso', 'desc')
                ->get();

            return ResponseHelper::success(
                $traspasos,
                'Traspasos obtenidos correctamente'
            );
        } catch (\Throwable $e) {
            return ResponseHelper::error(
                'Error al obtener los traspasos: ' . $e->getMessage(),
                500
            );
        }
    }


    // Obtener un traspaso con sus productos
    public function VerTraspaso($id)
    {
        try {
            $traspaso = Traspasos::with([
                'empresa',
                'empresa.domicilio',
                'almacenOrigen.sucursal',
                'almacenDestino.sucursal',
                'detalle.producto.unidadMedida',
            ])->find($id);

            if (!$traspaso) {
                return ResponseHelper::error(
                    'El traspaso no existe',
                    404
                );
            }

            return ResponseHelper::success(
                $traspaso,
                'Traspaso obtenido correctamente'
            );
        } catch (\Throwable $e) {
            return ResponseHelper::error(
                'Error al consultar el traspaso: ' . $e->getMessage(),
                500
            );
        }
    }


    // Registrar un traspaso
    public function CrearTraspaso(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'Serie' => 'required|string|max:20',
            'Folio' => 'required|integer|min:1',
            'IDAlmacenOrigen' => 'required|integer|exists:almacenes,IDAlmacen',
            'IDAlmacenDestino' => 'required|integer|different:IDAlmacenOrigen|exists:almacenes,IDAlmacen',
            'FechaRegistro' => 'required|date',
            'Concepto' => 'nullable|string|max:255',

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

                // Validar que no exista la misma serie y folio.
                $duplicado = Traspasos::where('Serie', $request->Serie)
                    ->where('Folio', $request->Folio)
                    ->lockForUpdate()
                    ->exists();

                if ($duplicado) {
                    return ResponseHelper::error(
                        'Ya existe un traspaso con esa serie y folio',
                        422
                    );
                }

                // Obtener y bloquear los almacenes.
                $almacenOrigen = Almacenes::where(
                    'IDAlmacen',
                    $request->IDAlmacenOrigen
                )->lockForUpdate()->first();

                $almacenDestino = Almacenes::where(
                    'IDAlmacen',
                    $request->IDAlmacenDestino
                )->lockForUpdate()->first();

                if (!$almacenOrigen || !$almacenDestino) {
                    return ResponseHelper::error(
                        'No se encontraron los almacenes seleccionados',
                        404
                    );
                }

                // Ambos almacenes deben pertenecer a la misma empresa.
                if ($almacenOrigen->IDEmpresa != $almacenDestino->IDEmpresa) {
                    return ResponseHelper::error(
                        'Los almacenes deben pertenecer a la misma empresa',
                        422
                    );
                }

                // Obtener la empresa del almacén origen.
                $IDEmpresa = $almacenOrigen->IDEmpresa;

                // Evitar productos repetidos en el detalle.
                $productos = collect($request->detalle)->pluck('IDProducto');

                if ($productos->count() !== $productos->unique()->count()) {
                    return ResponseHelper::error(
                        'No puedes agregar el mismo producto más de una vez',
                        422
                    );
                }

                // Comprobar existencias del almacén origen.
                foreach ($request->detalle as $movimiento) {

                    $existencia = Existencias::where(
                        'IDAlmacen',
                        $request->IDAlmacenOrigen
                    )
                        ->where('IDProducto', $movimiento['IDProducto'])
                        ->lockForUpdate()
                        ->first();

                    if (
                        !$existencia ||
                        (float) $existencia->Existencia < (float) $movimiento['Cantidad']
                    ) {
                        return ResponseHelper::error(
                            'Existencias insuficientes para el producto ID ' .
                                $movimiento['IDProducto'],
                            422
                        );
                    }
                }

                // Crear encabezado del traspaso.
                $traspaso = Traspasos::create([
                    'Serie' => $request->Serie,
                    'Folio' => $request->Folio,
                    'IDEmpresa' => $IDEmpresa,
                    'IDAlmacenOrigen' => $request->IDAlmacenOrigen,
                    'IDAlmacenDestino' => $request->IDAlmacenDestino,
                    'FechaRegistro' => $request->FechaRegistro,
                    'Concepto' => $request->Concepto,
                    'Estado' => 'Registrado',
                ]);

                // Registrar detalle y mover existencias.
                foreach ($request->detalle as $movimiento) {

                    $cantidad = (float) $movimiento['Cantidad'];

                    TraspasoDetalle::create([
                        'IDTraspaso' => $traspaso->IDTraspaso,
                        'IDProducto' => $movimiento['IDProducto'],
                        'Cantidad' => $cantidad,
                    ]);

                    // Descontar del almacén origen.
                    $existenciaOrigen = Existencias::where(
                        'IDAlmacen',
                        $request->IDAlmacenOrigen
                    )
                        ->where('IDProducto', $movimiento['IDProducto'])
                        ->lockForUpdate()
                        ->firstOrFail();

                    $existenciaOrigen->Existencia =
                        (float) $existenciaOrigen->Existencia - $cantidad;

                    $existenciaOrigen->UltimaActualizacion = now();
                    $existenciaOrigen->save();

                    // Buscar existencia en el almacén destino.
                    $existenciaDestino = Existencias::where(
                        'IDAlmacen',
                        $request->IDAlmacenDestino
                    )
                        ->where('IDProducto', $movimiento['IDProducto'])
                        ->lockForUpdate()
                        ->first();

                    if (!$existenciaDestino) {
                        $existenciaDestino = new Existencias([
                            'IDAlmacen' => $request->IDAlmacenDestino,
                            'IDProducto' => $movimiento['IDProducto'],
                            'Existencia' => 0,
                        ]);
                    }

                    // Aumentar en el almacén destino.
                    $existenciaDestino->Existencia =
                        (float) $existenciaDestino->Existencia + $cantidad;

                    $existenciaDestino->UltimaActualizacion = now();
                    $existenciaDestino->save();
                }

                return ResponseHelper::success(
                    $traspaso->load([
                        'empresa',
                        'almacenOrigen',
                        'almacenDestino',
                        'detalle.producto.unidadMedida',
                    ]),
                    'Traspaso registrado correctamente'
                );
            });
        } catch (\Throwable $e) {
            return ResponseHelper::error(
                'Error al registrar el traspaso: ' . $e->getMessage(),
                500
            );
        }
    }


    // Revertir movimientos de un traspaso
    private function RevertirMovimientos(Traspasos $traspaso)
    {
        // Obtener los almacenes del traspaso.
        $almacenOrigen = Almacenes::where(
            'IDAlmacen',
            $traspaso->IDAlmacenOrigen
        )
            ->lockForUpdate()
            ->firstOrFail();

        $almacenDestino = Almacenes::where(
            'IDAlmacen',
            $traspaso->IDAlmacenDestino
        )
            ->lockForUpdate()
            ->firstOrFail();

        // Comprobar que ambos almacenes pertenezcan a la misma empresa.
        if ($almacenOrigen->IDEmpresa != $almacenDestino->IDEmpresa) {
            throw new \Exception(
                'Los almacenes ya no pertenecen a la misma empresa.'
            );
        }

        // Comprobar que la empresa coincida con la registrada en el traspaso.
        if ($traspaso->IDEmpresa != $almacenOrigen->IDEmpresa) {
            throw new \Exception(
                'La empresa del traspaso no coincide con la de sus almacenes.'
            );
        }

        // Recorrer los movimientos del traspaso.
        foreach (
            $traspaso->detalle()
                ->orderByDesc('IDMovimiento')
                ->lockForUpdate()
                ->get() as $d
        ) {

            // Buscar existencia del producto en el almacén destino.
            $existenciaDestino = Existencias::where(
                'IDProducto',
                $d->IDProducto
            )
                ->where('IDAlmacen', $traspaso->IDAlmacenDestino)
                ->lockForUpdate()
                ->first();

            if (!$existenciaDestino) {
                throw new \Exception(
                    'No existe el registro de existencias del producto en el almacén destino.'
                );
            }

            // Comprobar que el destino tenga suficiente cantidad.
            if ((float) $existenciaDestino->Existencia < (float) $d->Cantidad) {
                throw new \Exception(
                    'La existencia del almacén destino no alcanza para cancelar el traspaso.'
                );
            }

            // Buscar existencia del producto en el almacén origen.
            $existenciaOrigen = Existencias::where(
                'IDProducto',
                $d->IDProducto
            )
                ->where('IDAlmacen', $traspaso->IDAlmacenOrigen)
                ->lockForUpdate()
                ->first();

            // Crear el registro si no existe.
            if (!$existenciaOrigen) {
                $existenciaOrigen = new Existencias([
                    'IDAlmacen' => $traspaso->IDAlmacenOrigen,
                    'IDProducto' => $d->IDProducto,
                    'Existencia' => 0,
                ]);
            }

            // Restar la cantidad del almacén destino.
            $existenciaDestino->Existencia =
                (float) $existenciaDestino->Existencia - (float) $d->Cantidad;

            $existenciaDestino->UltimaActualizacion = now();
            $existenciaDestino->save();

            // Regresar la cantidad al almacén origen.
            $existenciaOrigen->Existencia =
                (float) $existenciaOrigen->Existencia + (float) $d->Cantidad;

            $existenciaOrigen->UltimaActualizacion = now();
            $existenciaOrigen->save();
        }
    }


    // Cancelar traspaso
    public function CancelarTraspaso($id)
    {
        try {
            DB::transaction(function () use ($id) {

                // Bloquear el traspaso.
                $traspaso = Traspasos::where('IDTraspaso', $id)
                    ->lockForUpdate()
                    ->first();

                if (!$traspaso) {
                    throw new \Exception('Traspaso no encontrado.');
                }

                if (strtolower($traspaso->Estado) === 'cancelado') {
                    throw new \Exception('El traspaso ya está cancelado.');
                }

                // Revertir las cantidades de los almacenes.
                $this->RevertirMovimientos($traspaso);

                // Actualizar el estado.
                $traspaso->update([
                    'Estado' => 'Cancelado',
                ]);
            });

            $traspaso = Traspasos::with([
                'empresa',
                'almacenOrigen',
                'almacenDestino',
                'detalle.producto.unidadMedida',
            ])->find($id);

            return ResponseHelper::success(
                $traspaso,
                'Traspaso cancelado correctamente'
            );
        } catch (\Throwable $e) {
            $codigo = $e->getMessage() === 'Traspaso no encontrado.' ? 404 : 400;

            return ResponseHelper::error(
                $e->getMessage(),
                $codigo
            );
        }
    }


    // Eliminar traspaso en caso de estar cancelado
    public function EliminarTraspaso($id)
    {
        try {
            DB::transaction(function () use ($id) {

                $traspaso = Traspasos::where('IDTraspaso', $id)
                    ->lockForUpdate()
                    ->first();

                if (!$traspaso) {
                    throw new \Exception('Traspaso no encontrado.');
                }

                if (strtolower($traspaso->Estado) !== 'cancelado') {
                    throw new \Exception(
                        'Solo se puede eliminar el traspaso si está cancelado.'
                    );
                }

                // Eliminar primero los movimientos.
                TraspasoDetalle::where(
                    'IDTraspaso',
                    $traspaso->IDTraspaso
                )->delete();

                // Eliminar el encabezado.
                $traspaso->delete();
            });

            return ResponseHelper::success(
                null,
                'Traspaso eliminado correctamente'
            );
        } catch (\Throwable $e) {
            $codigo = $e->getMessage() === 'Traspaso no encontrado.' ? 404 : 400;

            return ResponseHelper::error(
                'Error al eliminar el traspaso: ' . $e->getMessage(),
                $codigo
            );
        }
    }
}
