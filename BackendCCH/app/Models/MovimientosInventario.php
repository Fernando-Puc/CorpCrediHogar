<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MovimientosInventario extends Model
{
    protected $table = 'movimientos_inventario';

    protected $primaryKey = 'IDMovimientoInventario';

    protected $fillable = [
        'Serie',
        'Folio',
        'IDEmpresa',
        'IDAlmacen',
        'FechaRegistro',
        'TipoMovimiento',
        'Notas',
        'Estado',
    ];

    public function empresa(): BelongsTo
    {
        return $this->belongsTo(Empresas::class, 'IDEmpresa', 'IDEmpresa');
    }

    public function almacen(): BelongsTo
    {
        return  $this->belongsTo(
            Almacenes::class,
            'IDAlmacen',
            'IDAlmacen'

        );
    }

    public function detalle(): HasMany
    {
        return $this->hasMany(
            MovimientoInventarioDetalle::class,
            'IDMovimientoInventario',
            'IDMovimientoInventario'
        );
    }
}
