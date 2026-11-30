<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('traspasos', function (Blueprint $table) {
            $table->bigIncrements('IDTraspaso');

            $table->string('Serie', 20);
            $table->unsignedBigInteger('Folio');
            $table->unsignedBigInteger('IDEmpresa');
            $table->unsignedBigInteger('IDAlmacenOrigen');
            $table->unsignedBigInteger('IDAlmacenDestino');
            $table->dateTime('FechaRegistro');
            $table->string('Concepto')->nullable();
            $table->string('Estado', 20)->default('Registrado');
            $table->timestamps();

            $table->foreign('IDEmpresa')
                ->references('IDEmpresa')
                ->on('empresas')
                ->restrictOnDelete();
            $table->unique(['Serie', 'Folio']);
            $table->foreign('IDAlmacenOrigen')
                ->references('IDAlmacen')
                ->on('almacenes')
                ->restrictOnDelete();
            $table->foreign('IDAlmacenDestino')
                ->references('IDAlmacen')
                ->on('almacenes')
                ->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('traspasos');
    }
};
