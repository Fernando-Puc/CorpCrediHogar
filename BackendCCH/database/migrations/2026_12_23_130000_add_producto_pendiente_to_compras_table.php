<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Guarda el producto que quedó a medio capturar en un borrador.
     */
    public function up(): void
    {
        Schema::table('compras', function (Blueprint $table) {
            $table->json('ProductoPendiente')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('compras', function (Blueprint $table) {
            $table->dropColumn('ProductoPendiente');
        });
    }
};
