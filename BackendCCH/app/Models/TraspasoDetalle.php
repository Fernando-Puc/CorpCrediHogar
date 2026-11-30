<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TraspasoDetalle extends Model
{
    protected $table = 'traspaso_detalle';
    protected $primaryKey = 'IDMovimiento';

    protected $fillable = [
        'IDTraspaso',
        'IDProducto',
        'Cantidad',
    ];

    public function traspaso()
    {
        return $this->belongsTo(
            Traspasos::class,
            'IDTraspaso',
            'IDTraspaso'
        );
    }

    public function producto()
    {
        return $this->belongsTo(
            Productos::class,
            'IDProducto',
            'IDProducto'
        );
    }
}
