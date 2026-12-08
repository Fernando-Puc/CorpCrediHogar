
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('movimiento_inventario_detalle', function (Blueprint $table) {
            $table->bigIncrements('IDMovimiento');

            $table->unsignedBigInteger('IDMovimientoInventario');
            $table->unsignedBigInteger('IDProducto');
            $table->decimal('Cantidad', 15, 4);
            $table->timestamps();

            $table->foreign('IDMovimientoInventario')
                ->references('IDMovimientoInventario')
                ->on('movimientos_inventario')
                ->restrictOnDelete();

            $table->foreign('IDProducto')
                ->references('IDProducto')
                ->on('productos')
                ->restrictOnDelete();

            $table->index(
                ['IDMovimientoInventario', 'IDProducto'],
                'movimiento_inventario_detalle_producto_index'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('movimiento_inventario_detalle');
    }
};
