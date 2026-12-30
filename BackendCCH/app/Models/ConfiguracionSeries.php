<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class ConfiguracionSeries extends Model
{
    protected $table = 'configuracion_series';
    protected $primaryKey = 'IDConfiguracion';

    protected $fillable = [
        'Modulo',
        'Serie',
        'UltimoFolio',
        'SerieAutomatica',
    ];

    protected $appends = ['Nombre', 'SiguienteFolio'];

    protected $casts = [
        'SerieAutomatica' => 'boolean',
    ];

    // Tabla es null cuando el folio se captura a mano.
    private const MODULOS = [
        'compras' => ['Nombre' => 'Compras', 'Tabla' => null],
        'traspasos' => ['Nombre' => 'Traspasos', 'Tabla' => 'traspasos'],
        'movimientos' => ['Nombre' => 'Movimientos de inventario', 'Tabla' => 'movimientos_inventario'],
    ];

    public function getNombreAttribute(): string
    {
        return self::MODULOS[$this->Modulo]['Nombre'] ?? $this->Modulo;
    }

    public function getSiguienteFolioAttribute(): ?int
    {
        return $this->SiguienteFolioDe($this->Serie);
    }

    public function SiguienteFolioDe(string $serie): ?int
    {
        $tabla = self::MODULOS[$this->Modulo]['Tabla'] ?? null;

        if (!$tabla) {
            return null;
        }

        $ultimo = (int) DB::table($tabla)->where('Serie', $serie)->max('Folio');
        $contador = $serie === $this->Serie ? (int) $this->UltimoFolio : 0;

        return max($ultimo, $contador) + 1;
    }

    // Usa la serie configurada o la que escribió el usuario.
    public function ObtenerSerie(?string $serieManual): string
    {
        if ($this->SerieAutomatica) {
            return $this->Serie;
        }

        if (!$serieManual) {
            throw new \Exception('La serie es requerida');
        }

        return strtoupper($serieManual);
    }

    // Aparta el siguiente folio. Se usa dentro de una transacción.
    public static function AsignarFolio(string $modulo, ?string $serieManual = null): array
    {
        $config = self::where('Modulo', $modulo)->lockForUpdate()->firstOrFail();
        $serie = $config->ObtenerSerie($serieManual);
        $folio = $config->SiguienteFolioDe($serie);

        if ($serie === $config->Serie) {
            $config->update(['UltimoFolio' => $folio]);
        }

        return ['Serie' => $serie, 'Folio' => $folio];
    }
}
