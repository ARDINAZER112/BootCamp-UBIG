<?php

namespace App\Services;

use App\Models\Loan;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Support\Fmt;
use Illuminate\Support\Facades\DB;

/** Query aggregation: dipakai bersama oleh API (admin/reports/summary) dan dashboard Blade. */
class ReportService
{
    public function summary(): array
    {
        $paid = ['paid', 'completed'];

        // GROUP BY status
        $orderStats = Order::selectRaw('status, COUNT(*) as count, COALESCE(SUM(total),0) as total')
            ->groupBy('status')->get()->keyBy('status');

        $loanStats = Loan::selectRaw('status, COUNT(*) as count, COALESCE(SUM(amount),0) as amount')
            ->groupBy('status')->get()->keyBy('status');

        // JOIN + GROUP BY + SUM: produk terlaris
        $topProducts = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->join('products', 'products.id', '=', 'order_items.product_id')
            ->whereIn('orders.status', $paid)
            ->groupBy('products.id', 'products.name')
            ->selectRaw('products.id, products.name, SUM(order_items.qty) as qty, SUM(order_items.qty * order_items.price) as revenue')
            ->orderByDesc('qty')->limit(5)->get()
            ->map(fn ($r) => ['id' => $r->id, 'name' => $r->name, 'qty' => (int) $r->qty, 'revenue' => Fmt::money($r->revenue)]);

        // penjualan per kategori (lewat dua pivot)
        $byCategory = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->join('category_product', 'category_product.product_id', '=', 'order_items.product_id')
            ->join('categories', 'categories.id', '=', 'category_product.category_id')
            ->whereIn('orders.status', $paid)
            ->groupBy('categories.id', 'categories.name')
            ->selectRaw('categories.name, SUM(order_items.qty * order_items.price) as revenue')
            ->orderByDesc('revenue')->get()
            ->map(fn ($r) => ['name' => $r->name, 'revenue' => Fmt::money($r->revenue)]);

        // penjualan per hari (30 hari), dikelompokkan di zona Asia/Jakarta
        $tz = config('kopdes.timezone');
        $perDay = Order::whereIn('status', $paid)
            ->where('created_at', '>=', now()->subDays(30))
            ->get(['total', 'created_at'])
            ->groupBy(fn ($o) => $o->created_at->timezone($tz)->format('Y-m-d'))
            ->map(fn ($g, $date) => ['date' => $date, 'orders' => $g->count(), 'total' => Fmt::money($g->sum('total'))])
            ->sortKeys()->values();

        return [
            'members'          => User::where('role', 'user')->count(),
            'products'         => Product::count(),
            'low_stock'        => Product::where('stock', '<=', 10)->count(),
            'sales_total'      => Fmt::money(Order::whereIn('status', $paid)->sum('total')),
            'savings_total'    => Fmt::money(User::sum('savings_balance')),
            'orders_by_status' => $orderStats->map(fn ($r) => ['count' => (int) $r->count, 'total' => Fmt::money($r->total)]),
            'loans_by_status'  => $loanStats->map(fn ($r) => ['count' => (int) $r->count, 'amount' => Fmt::money($r->amount)]),
            'top_products'     => $topProducts,
            'sales_by_category' => $byCategory,
            'sales_per_day'    => $perDay,
        ];
    }
}
