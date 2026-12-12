
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('empresas', function (Blueprint $table) {
            $table->string('RFC', 13)->nullable()->after('Nombre');

            $table->unsignedBigInteger('IDDomicilio')
                ->nullable()
                ->after('RFC');

            $table->foreign('IDDomicilio')
                ->references('IDDomicilio')
                ->on('domicilios')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('empresas', function (Blueprint $table) {
            $table->dropForeign(['IDDomicilio']);
            $table->dropColumn(['RFC', 'IDDomicilio']);
        });
    }
};
