<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MovimientoInventarioDetalle extends Model
{
    protected $table = 'movimiento_inventario_detalle';
    protected $primaryKey = 'IDMovimiento';
    protected $fillable = [
        'IDMovimientoInventario',
        'IDProducto',
        'Cantidad',
    ];

    public function movimiento(): BelongsTo
    {
        return $this->belongsTo(
            MovimientosInventario::class,
            'IDMovimientoInventario',
            'IDMovimientoInventario'
        );
    }

    public function producto(): BelongsTo
    {
        return $this->belongsTo(
            Productos::class,
            'IDProducto',
            'IDProducto'
        );
    }
}
