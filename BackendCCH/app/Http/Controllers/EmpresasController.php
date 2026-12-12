<?php

namespace App\Http\Controllers;

use App\Models\Empresas;
use App\Models\Domicilios;
use App\Helpers\ResponseHelper;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;

class EmpresasController extends Controller
{
    //Obtener todas las empresas
    public function ObtenerEmpresas()
    {
        $empresas = Empresas::with('domicilio')->get();

        return ResponseHelper::success(
            $empresas,
            'Empresas obtenidas correctamente'
        );
    }

    //Crear una empresa
    public function CrearEmpresa(Request $request)
    {
        $validator = Validator::make(
            $request->all(),
            [
                'Folio' => 'required|string|max:255|unique:empresas,Folio',
                'Nombre' => 'required|string|max:255|unique:empresas,Nombre',
                'RFC' => 'nullable|string|max:13',

                'domicilio' => 'nullable|array',
                'domicilio.Pais' => 'nullable|string|max:100',
                'domicilio.CodigoPostal' => 'nullable|string|max:10',
                'domicilio.Estado' => 'nullable|string|max:100',
                'domicilio.Municipio' => 'nullable|string|max:100',
                'domicilio.Ciudad' => 'nullable|string|max:100',
                'domicilio.Colonia' => 'nullable|string|max:150',
                'domicilio.Calle' => 'nullable|string|max:255',
                'domicilio.NumInterior' => 'nullable|string|max:20',
                'domicilio.NumExterior' => 'nullable|string|max:20',
            ]
        );

        if ($validator->fails()) {
            return ResponseHelper::error($validator->errors()->first(), 400);
        }

        try {
            $empresa = DB::transaction(function () use ($request) {

                $domicilio = null;

                if ($request->filled('domicilio')) {
                    $domicilio = Domicilios::create(
                        $request->input('domicilio')
                    );
                }

                $empresa = new Empresas();
                $empresa->Folio = $request->input('Folio');
                $empresa->Nombre = $request->input('Nombre');
                $empresa->RFC = $request->input('RFC');
                $empresa->IDDomicilio = $domicilio?->IDDomicilio;
                $empresa->save();

                return $empresa->load('domicilio');
            });

            return ResponseHelper::success(
                $empresa,
                'Empresa creada exitosamente',
                201
            );
        } catch (\Throwable $e) {
            return ResponseHelper::error(
                'Error al crear empresa: ' . $e->getMessage(),
                500
            );
        }
    }

    //Actualizar empresa
    public function ActualizarEmpresa(Request $request, $id)
    {
        $empresa = Empresas::find($id);

        if (!$empresa) {
            return ResponseHelper::error('Empresa no encontrada', 404);
        }

        $validator = Validator::make($request->all(), [
            'Folio' => 'required|string|max:255|unique:empresas,Folio,' . $id . ',IDEmpresa',
            'Nombre' => 'required|string|max:255|unique:empresas,Nombre,' . $id . ',IDEmpresa',
            'RFC' => 'nullable|string|max:13',

            'domicilio' => 'nullable|array',
            'domicilio.Pais' => 'nullable|string|max:100',
            'domicilio.CodigoPostal' => 'nullable|string|max:10',
            'domicilio.Estado' => 'nullable|string|max:100',
            'domicilio.Municipio' => 'nullable|string|max:100',
            'domicilio.Ciudad' => 'nullable|string|max:100',
            'domicilio.Colonia' => 'nullable|string|max:150',
            'domicilio.Calle' => 'nullable|string|max:255',
            'domicilio.NumInterior' => 'nullable|string|max:20',
            'domicilio.NumExterior' => 'nullable|string|max:20',
        ]);

        if ($validator->fails()) {
            return ResponseHelper::error($validator->errors()->first(), 400);
        }

        try {
            $empresa = DB::transaction(function () use ($request, $empresa) {

                $empresa->Folio = $request->input('Folio');
                $empresa->Nombre = $request->input('Nombre');
                $empresa->RFC = $request->input('RFC');

                if ($request->filled('domicilio')) {

                    if ($empresa->IDDomicilio) {
                        $domicilio = Domicilios::find(
                            $empresa->IDDomicilio
                        );

                        if ($domicilio) {
                            $domicilio->update(
                                $request->input('domicilio')
                            );
                        } else {
                            $domicilio = Domicilios::create(
                                $request->input('domicilio')
                            );

                            $empresa->IDDomicilio = $domicilio->IDDomicilio;
                        }
                    } else {
                        $domicilio = Domicilios::create(
                            $request->input('domicilio')
                        );

                        $empresa->IDDomicilio = $domicilio->IDDomicilio;
                    }
                }

                $empresa->save();

                return $empresa->load('domicilio');
            });

            return ResponseHelper::success(
                $empresa,
                'Empresa actualizada correctamente'
            );
        } catch (\Throwable $e) {
            return ResponseHelper::error(
                'Error al actualizar empresa: ' . $e->getMessage(),
                500
            );
        }
    }

    //Eliminar empresa
    public function EliminarEmpresa($id)
    {
        $empresa = Empresas::findOrFail($id);
        $empresa->delete();

        return ResponseHelper::success(
            $empresa,
            'Empresa eliminada correctamente'
        );
    }

    //Ver Empresa
    public function verEmpresa($id)
    {
        $empresa = Empresas::with('domicilio')->find($id);

        if (!$empresa) {
            return ResponseHelper::error('Empresa no encontrada', 404);
        }

        $empresaFormateada = [
            'IDEmpresa' => $empresa->IDEmpresa,
            'Folio' => $empresa->Folio,
            'Nombre' => $empresa->Nombre,
            'RFC' => $empresa->RFC,
            'IDDomicilio' => $empresa->IDDomicilio,
            'domicilio' => $empresa->domicilio
        ];

        return ResponseHelper::success(
            $empresaFormateada,
            'Detalles de la empresa obtenidos correctamente'
        );
    }
}
