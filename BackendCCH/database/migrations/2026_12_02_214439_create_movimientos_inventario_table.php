
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('movimientos_inventario', function (Blueprint $table) {
            $table->bigIncrements('IDMovimientoInventario');
            $table->string('Serie', 10);
            $table->unsignedBigInteger('Folio');
            $table->unsignedBigInteger('IDEmpresa');
            $table->unsignedBigInteger('IDAlmacen');
            $table->date('FechaRegistro');
            $table->string('TipoMovimiento', 20);
            $table->text('Notas')->nullable();
            $table->string('Estado', 20)->default('Registrado');
            $table->timestamps();
            $table->unique(
                ['Serie', 'Folio'],
                'movimientos_inventario_serie_folio_unique'
            );

            $table->foreign('IDEmpresa')
                ->references('IDEmpresa')
                ->on('empresas')
                ->restrictOnDelete();

            $table->foreign('IDAlmacen')
                ->references('IDAlmacen')
                ->on('almacenes')
                ->restrictOnDelete();

            $table->index('FechaRegistro');
            $table->index('TipoMovimiento');
            $table->index('Estado');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('movimientos_inventario');
    }
};
