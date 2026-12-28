<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('slug')->unique();
            $t->timestamps();
        });

        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('sku')->unique();
            $t->decimal('price', 12, 2);
            $t->unsignedInteger('stock')->default(0);
            $t->string('unit')->default('pcs');
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        // PIVOT polos (many-to-many produk <-> kategori)
        Schema::create('category_product', function (Blueprint $t) {
            $t->id();
            $t->foreignId('category_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained()->cascadeOnDelete();
            $t->unique(['category_id', 'product_id']);
        });

        Schema::create('orders', function (Blueprint $t) {
            $t->id();
            $t->string('code')->unique();                 // ORD-20261125-0001
            $t->foreignId('user_id')->constrained();
            $t->decimal('total', 15, 2);
            $t->enum('status', ['pending', 'paid', 'completed', 'cancelled'])->default('pending');
            $t->timestamp('paid_at')->nullable();
            $t->timestamps();
        });

        // PIVOT dengan kolom ekstra (many-to-many order <-> produk)
        Schema::create('order_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained();
            $t->unsignedInteger('qty');
            $t->decimal('price', 12, 2);                  // harga saat checkout (snapshot)
            $t->timestamps();
            $t->unique(['order_id', 'product_id']);
        });

        Schema::create('saving_transactions', function (Blueprint $t) {
            $t->id();
            $t->string('code')->unique();                 // SIM-20261125-0001
            $t->foreignId('user_id')->constrained();
            $t->enum('type', ['pokok', 'wajib', 'sukarela']);
            $t->enum('direction', ['in', 'out']);
            $t->decimal('amount', 15, 2);
            $t->decimal('balance_after', 15, 2);
            $t->string('note')->nullable();
            $t->timestamps();
        });

        Schema::create('loans', function (Blueprint $t) {
            $t->id();
            $t->string('code')->unique();                 // PJM-20261125-0001
            $t->foreignId('user_id')->constrained();
            $t->decimal('amount', 15, 2);
            $t->unsignedTinyInteger('tenor_months');
            $t->decimal('interest_rate', 5, 2);           // % per bulan (flat)
            $t->decimal('total_payable', 15, 2);
            $t->string('purpose')->nullable();
            $t->enum('status', ['pending', 'approved', 'rejected', 'disbursed', 'paid'])->default('pending');
            $t->string('note')->nullable();
            $t->foreignId('approved_by')->nullable()->constrained('users');
            $t->timestamp('approved_at')->nullable();
            $t->timestamp('disbursed_at')->nullable();
            $t->timestamp('paid_at')->nullable();
            $t->timestamps();
        });

        // counter untuk Custom Reference Code Generator
        Schema::create('reference_counters', function (Blueprint $t) {
            $t->string('counter_key')->primary();         // contoh: ORD-20261125
            $t->unsignedInteger('value')->default(0);
        });
    }

    public function down(): void
    {
        foreach (['reference_counters', 'loans', 'saving_transactions', 'order_items', 'orders',
                  'category_product', 'products', 'categories'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
