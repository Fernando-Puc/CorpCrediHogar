<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Agrega el estado borrador y permite guardar compras incompletas.
     */
    public function up(): void
    {
        Schema::table('compras', function (Blueprint $table) {
            $table->enum('Estado', ['borrador', 'registrada', 'cancelada'])->default('registrada')->change();
            $table->string('Serie', 10)->nullable()->change();
            $table->string('Folio')->nullable()->change();
            $table->unsignedBigInteger('IDProveedor')->nullable()->change();
        });
    }

    /**
     * Antes de revertir se deben registrar o eliminar los borradores.
     */
    public function down(): void
    {
        Schema::table('compras', function (Blueprint $table) {
            $table->enum('Estado', ['registrada', 'cancelada'])->default('registrada')->change();
            $table->string('Serie', 10)->nullable(false)->change();
            $table->string('Folio')->nullable(false)->change();
            $table->unsignedBigInteger('IDProveedor')->nullable(false)->change();
        });
    }
};
