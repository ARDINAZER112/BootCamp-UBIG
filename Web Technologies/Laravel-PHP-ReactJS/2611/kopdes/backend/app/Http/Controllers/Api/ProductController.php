<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller
{
    /** Filtering dinamis + sorting + pagination + aggregation (sold_qty). */
    public function index(Request $r)
    {
        $sortable = ['name', 'price', 'stock', 'created_at', 'sold_qty'];   // whitelist kolom
        $sortBy   = in_array($r->sort_by, $sortable, true) ? $r->sort_by : 'created_at';
        $sortDir  = $r->sort_dir === 'asc' ? 'asc' : 'desc';

        $q = Product::query()
            ->select('products.*')
            // subquery agregat: total terjual (hanya order paid/completed)
            ->addSelect(['sold_qty' => DB::table('order_items')
                ->selectRaw('COALESCE(SUM(qty), 0)')
                ->whereColumn('order_items.product_id', 'products.id')
                ->whereIn('order_id', fn ($s) => $s->select('id')->from('orders')->whereIn('status', ['paid', 'completed'])),
            ])
            ->with('categories')
            ->when($r->search, fn ($q, $s) => $q->where(fn ($w) => $w->where('name', 'like', "%$s%")->orWhere('sku', 'like', "%$s%")))
            ->when($r->category, fn ($q, $c) => $q->whereHas('categories', fn ($w) => $w->where('slug', $c)))
            ->when($r->min_price, fn ($q, $v) => $q->where('price', '>=', $v))
            ->when($r->max_price, fn ($q, $v) => $q->where('price', '<=', $v))
            ->when($r->boolean('in_stock'), fn ($q) => $q->where('stock', '>', 0))
            ->orderBy($sortBy, $sortDir);

        // hanya admin yang boleh melihat produk non-aktif (via token opsional)
        if (! ($r->user('sanctum')?->isAdmin())) {
            $q->where('is_active', true);
        }

        return ProductResource::collection($q->paginate(min((int) ($r->per_page ?: 12), 50)));
    }

    // ---- ADMIN (role:admin) ----

    public function store(Request $r)
    {
        $data = $this->validated($r);
        $product = DB::transaction(function () use ($data) {
            $p = Product::create(collect($data)->except('category_ids')->all());
            $p->categories()->sync($data['category_ids'] ?? []);   // many-to-many sync
            return $p;
        });

        return (new ProductResource($product->load('categories')))->response()->setStatusCode(201);
    }

    public function update(Request $r, Product $product)
    {
        $data = $this->validated($r, $product->id);
        DB::transaction(function () use ($data, $product) {
            $product->update(collect($data)->except('category_ids')->all());
            if (array_key_exists('category_ids', $data)) {
                $product->categories()->sync($data['category_ids']);
            }
        });

        return new ProductResource($product->load('categories'));
    }

    public function destroy(Product $product)
    {
        if ($product->orders()->exists()) {   // guard: sudah pernah dipesan -> jangan hapus
            return response()->json(['message' => 'Produk sudah pernah dipesan, nonaktifkan saja (is_active=false)'], 409);
        }
        $product->categories()->detach();
        $product->delete();

        return response()->json(['message' => 'Produk dihapus']);
    }

    private function validated(Request $r, ?int $ignoreId = null): array
    {
        return $r->validate([
            'name'           => 'required|string|max:120',
            'sku'            => 'required|string|max:40|unique:products,sku'.($ignoreId ? ",$ignoreId" : ''),
            'price'          => 'required|numeric|min:0',
            'stock'          => 'required|integer|min:0',
            'unit'           => 'nullable|string|max:20',
            'is_active'      => 'boolean',
            'category_ids'   => 'array',
            'category_ids.*' => 'integer|exists:categories,id',
        ]);
    }
}
