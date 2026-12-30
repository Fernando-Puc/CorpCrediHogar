<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Serie configurable de compras, traspasos y movimientos de inventario.
     */
    public function up(): void
    {
        Schema::create('configuracion_series', function (Blueprint $table) {
            $table->id('IDConfiguracion');
            $table->string('Modulo', 30)->unique();
            $table->string('Serie', 10);
            $table->unsignedBigInteger('UltimoFolio')->default(0);
            $table->timestamps();
        });

        foreach (['compras' => 'CM', 'traspasos' => 'TR', 'movimientos' => 'MOV'] as $modulo => $serie) {
            DB::table('configuracion_series')->insert([
                'Modulo' => $modulo,
                'Serie' => $serie,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // El folio de una compra solo es único dentro del mismo proveedor.
        Schema::table('compras', function (Blueprint $table) {
            $table->dropUnique(['Serie', 'Folio']);
            $table->unique(['Serie', 'Folio', 'IDProveedor']);
        });
    }

    public function down(): void
    {
        Schema::table('compras', function (Blueprint $table) {
            $table->dropUnique(['Serie', 'Folio', 'IDProveedor']);
            $table->unique(['Serie', 'Folio']);
        });

        Schema::dropIfExists('configuracion_series');
    }
};
