<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Empresas extends Model
{
    protected $table = 'empresas';

    protected $primaryKey = 'IDEmpresa';

    protected $fillable = [
        'Folio',
        'Nombre',
        'RFC',
        'IDDomicilio',
    ];

    protected $keyType = 'int';
    public $timestamps = true;

    public function domicilio()
    {
        return $this->belongsTo(
            Domicilios::class,
            'IDDomicilio',
            'IDDomicilio'
        );
    }
}
