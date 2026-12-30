<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Indica si la serie se llena sola o la escribe el usuario.
     */
    public function up(): void
    {
        Schema::table('configuracion_series', function (Blueprint $table) {
            $table->boolean('SerieAutomatica')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('configuracion_series', function (Blueprint $table) {
            $table->dropColumn('SerieAutomatica');
        });
    }
};
