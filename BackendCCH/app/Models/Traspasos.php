<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\TraspasoDetalle;

class Traspasos extends Model
{
    protected $table = 'traspasos';
    protected $primaryKey = 'IDTraspaso';

    protected $fillable = [
        'Serie',
        'Folio',
        'IDEmpresa',
        'IDAlmacenOrigen',
        'IDAlmacenDestino',
        'FechaRegistro',
        'Concepto',
        'Estado',
    ];

    protected $casts = [
        'FechaRegistro' => 'datetime',
    ];

    public function empresa()
    {
        return $this->belongsTo(
            Empresas::class,
            'IDEmpresa',
            'IDEmpresa'
        );
    }

    public function almacenOrigen()
    {
        return $this->belongsTo(
            Almacenes::class,
            'IDAlmacenOrigen',
            'IDAlmacen'
        );
    }

    public function almacenDestino()
    {
        return $this->belongsTo(
            Almacenes::class,
            'IDAlmacenDestino',
            'IDAlmacen'
        );
    }

    public function detalle()
    {
        return $this->hasMany(
            TraspasoDetalle::class,
            'IDTraspaso',
            'IDTraspaso'
        );
    }

        public function sucursal()
    {
        return $this->belongsTo(Sucursales::class, 'IDSucursal', 'IDSucursal');
    }
}
