<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('traspaso_detalle', function (Blueprint $table) {
            $table->bigIncrements('IDMovimiento');

            $table->unsignedBigInteger('IDTraspaso');
            $table->unsignedBigInteger('IDProducto');

            $table->decimal('Cantidad', 10, 2);

            $table->timestamps();

            $table->foreign('IDTraspaso')
                ->references('IDTraspaso')
                ->on('traspasos')
                ->restrictOnDelete();

            $table->foreign('IDProducto')
                ->references('IDProducto')
                ->on('productos')
                ->restrictOnDelete();

            $table->index(['IDTraspaso', 'IDProducto']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('traspaso_detalle');
    }
};
