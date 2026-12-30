<?php

namespace App\Http\Controllers;

use App\Helpers\ResponseHelper;
use App\Models\ConfiguracionSeries;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class ConfiguracionSeriesController extends Controller
{
    //Obtener la serie de cada módulo
    public function ObtenerSeries()
    {
        return ResponseHelper::success(
            ConfiguracionSeries::orderBy('IDConfiguracion')->get(),
            'Series obtenidas correctamente'
        );
    }

    //Actualizar las series
    public function ActualizarSeries(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'series' => 'required|array|min:1',
            'series.*.IDConfiguracion' => 'required|integer|exists:configuracion_series,IDConfiguracion',
            'series.*.Serie' => ['required', 'string', 'max:10', 'regex:/^[A-Z0-9]+$/', 'distinct'],
            'series.*.SerieAutomatica' => 'required|boolean',
        ], [
            'series.*.Serie.distinct' => 'No se puede repetir la misma serie',
            'series.*.Serie.regex' => 'La serie solo acepta mayúsculas y números',
        ]);

        if ($validator->fails()) {
            return ResponseHelper::error($validator->errors()->first(), 400);
        }

        DB::transaction(function () use ($request) {
            foreach ($request->input('series') as $item) {
                $config = ConfiguracionSeries::lockForUpdate()->find($item['IDConfiguracion']);

                $config->update([
                    'Serie' => $item['Serie'],
                    'SerieAutomatica' => $item['SerieAutomatica'],
                    // La serie nueva lleva su propia numeración.
                    'UltimoFolio' => $config->Serie === $item['Serie'] ? $config->UltimoFolio : 0,
                ]);
            }
        });

        return $this->ObtenerSeries();
    }

    //Siguiente folio de una serie escrita a mano
    public function SiguienteFolio(Request $request, $modulo)
    {
        $config = ConfiguracionSeries::where('Modulo', $modulo)->firstOrFail();

        return ResponseHelper::success(
            $config->SiguienteFolioDe(strtoupper((string) $request->query('Serie'))),
            'Folio obtenido correctamente'
        );
    }
}
