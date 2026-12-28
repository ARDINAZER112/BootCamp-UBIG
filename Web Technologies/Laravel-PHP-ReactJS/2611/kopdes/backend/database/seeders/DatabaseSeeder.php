<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Loan;
use App\Models\Order;
use App\Models\Product;
use App\Models\SavingTransaction;
use App\Models\User;
use App\Support\ReferenceCode;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            // ---------- USERS ----------
            User::create(['name' => 'Admin Kopdes', 'email' => 'admin@kopdes.test', 'password' => 'password',
                'role' => 'admin', 'member_no' => 'ADM-00001', 'joined_at' => now()->subYear()]);

            $budi = User::create(['name' => 'Budi Santoso', 'email' => 'budi@kopdes.test', 'password' => 'password',
                'role' => 'user', 'member_no' => 'KDM-00002', 'phone' => '081234567001', 'joined_at' => now()->subMonths(8)]);
            $siti = User::create(['name' => 'Siti Aminah', 'email' => 'siti@kopdes.test', 'password' => 'password',
                'role' => 'user', 'member_no' => 'KDM-00003', 'phone' => '081234567002', 'joined_at' => now()->subDays(10)]);
            $dewi = User::create(['name' => 'Dewi Lestari', 'email' => 'dewi@kopdes.test', 'password' => 'password',
                'role' => 'user', 'member_no' => 'KDM-00004', 'phone' => '081234567003', 'joined_at' => now()->subMonths(5)]);

            // ---------- KATEGORI & PRODUK ----------
            $cat = [];
            foreach (['Sembako', 'Pertanian', 'Perikanan', 'Kebutuhan Harian'] as $name) {
                $cat[$name] = Category::create(['name' => $name, 'slug' => \Illuminate\Support\Str::slug($name)]);
            }

            $rows = [
                ['Beras Premium 5kg',   'KDS-001', 68000,  120, 'sak',  ['Sembako']],
                ['Minyak Goreng 1L',    'KDS-002', 18000,  200, 'btl',  ['Sembako']],
                ['Gula Pasir 1kg',      'KDS-003', 17500,  150, 'kg',   ['Sembako']],
                ['Telur Ayam 1kg',      'KDS-004', 29000,   80, 'kg',   ['Sembako']],
                ['Pupuk Urea 50kg',     'KDS-005', 285000,  40, 'sak',  ['Pertanian']],
                ['Bibit Padi 5kg',      'KDS-006', 75000,   60, 'pak',  ['Pertanian']],
                ['Pakan Ikan 25kg',     'KDS-007', 310000,  25, 'sak',  ['Perikanan']],
                ['Ikan Lele Segar 1kg', 'KDS-008', 28000,   50, 'kg',   ['Perikanan', 'Sembako']],
                ['Sabun Cuci 800g',     'KDS-009', 21000,  100, 'pak',  ['Kebutuhan Harian']],
                ['Gas Elpiji 3kg',      'KDS-010', 22000,    5, 'tabung', ['Kebutuhan Harian']],   // stok menipis
            ];
            $p = [];
            foreach ($rows as [$name, $sku, $price, $stock, $unit, $cats]) {
                $p[$sku] = Product::create(compact('name', 'sku', 'price', 'stock', 'unit'));
                $p[$sku]->categories()->sync(collect($cats)->map(fn ($c) => $cat[$c]->id));   // pivot polos
            }

            // ---------- SIMPANAN ----------
            $saving = function (User $u, string $type, float $amount, int $daysAgo) {
                $u->savings_balance = (float) $u->savings_balance + $amount;
                $u->save();
                SavingTransaction::create([
                    'code' => ReferenceCode::next('SIM'), 'user_id' => $u->id, 'type' => $type,
                    'direction' => 'in', 'amount' => $amount, 'balance_after' => $u->savings_balance,
                ])->forceFill(['created_at' => now()->subDays($daysAgo)])->save();
            };
            $saving($budi, 'pokok', 100000, 240);
            $saving($budi, 'wajib', 600000, 120);
            $saving($budi, 'sukarela', 500000, 30);
            $saving($siti, 'pokok', 100000, 9);
            $saving($dewi, 'pokok', 100000, 150);
            $saving($dewi, 'wajib', 1200000, 60);

            // ---------- ORDER (pivot order_items) ----------
            $order = function (User $u, array $items, string $status, int $daysAgo) use ($p) {
                $total = 0;
                $lines = [];
                foreach ($items as $sku => $qty) {
                    $total += $p[$sku]->price * $qty;
                    $lines[$p[$sku]->id] = ['qty' => $qty, 'price' => $p[$sku]->price];
                    $p[$sku]->decrement('stock', $qty);
                }
                $o = Order::create(['code' => ReferenceCode::next('ORD'), 'user_id' => $u->id,
                    'total' => $total, 'status' => $status,
                    'paid_at' => in_array($status, ['paid', 'completed']) ? now()->subDays($daysAgo) : null]);
                $o->products()->attach($lines);
                $o->forceFill(['created_at' => now()->subDays($daysAgo)])->save();
            };
            $order($budi, ['KDS-001' => 2, 'KDS-002' => 3], 'completed', 12);
            $order($budi, ['KDS-005' => 1], 'paid', 3);
            $order($dewi, ['KDS-004' => 2, 'KDS-009' => 1], 'completed', 6);
            $order($siti, ['KDS-003' => 2], 'pending', 0);

            // ---------- PINJAMAN ----------
            Loan::create(['code' => ReferenceCode::next('PJM'), 'user_id' => $budi->id, 'amount' => 1000000,
                'tenor_months' => 6, 'interest_rate' => 1.5, 'total_payable' => 1090000, 'purpose' => 'Modal usaha tani',
                'status' => 'paid', 'approved_by' => 1, 'approved_at' => now()->subDays(100),
                'disbursed_at' => now()->subDays(98), 'paid_at' => now()->subDays(10)]);
            Loan::create(['code' => ReferenceCode::next('PJM'), 'user_id' => $dewi->id, 'amount' => 1500000,
                'tenor_months' => 12, 'interest_rate' => 1.5, 'total_payable' => 1770000, 'purpose' => 'Renovasi warung',
                'status' => 'pending']);
        });
    }
}
