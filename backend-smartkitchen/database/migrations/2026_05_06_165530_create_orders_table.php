<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
public function up(): void
{
    Schema::create('orders', function (Blueprint $table) {
        $table->id();
        $table->foreignId('table_id')->constrained();
        // user_id es el camarero que toma el pedido (puede ser nulo si es por QR)
        $table->foreignId('user_id')->nullable()->constrained();
        $table->enum('status', ['pending', 'cooking', 'ready', 'served', 'paid'])->default('pending');
        $table->decimal('total_amount', 8, 2)->default(0);
        $table->timestamps();
    });
}
    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
