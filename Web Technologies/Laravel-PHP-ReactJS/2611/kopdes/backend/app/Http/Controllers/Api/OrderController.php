<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\Product;
use App\Support\Fmt;
use App\Support\ReferenceCode;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    /** Admin melihat semua, user hanya miliknya. Ada filter + ringkasan agregat per status. */
    public function index(Request $r)
    {
        $user = $r->user();
        [$from, $to] = Fmt::range($r->from, $r->to);

        $q = Order::query()
            ->when(! $user->isAdmin(), fn ($q) => $q->where('user_id', $user->id))
            ->when($r->status, fn ($q, $s) => $q->where('status', $s))
            ->when($r->search, fn ($q, $s) => $q->where('code', 'like', "%$s%"))
            ->when($from, fn ($q, $f) => $q->where('created_at', '>=', $f))
            ->when($to, fn ($q, $t) => $q->where('created_at', '<=', $t));

        $summary = (clone $q)
            ->selectRaw('status, COUNT(*) as count, COALESCE(SUM(total),0) as total')
            ->groupBy('status')->get()
            ->mapWithKeys(fn ($r) => [$r->status => ['count' => (int) $r->count, 'total' => Fmt::money($r->total)]]);

        $orders = $q->with(['user', 'products'])->orderByDesc('created_at')->orderByDesc('id')
            ->paginate(min((int) ($r->per_page ?: 10), 50));

        return OrderResource::collection($orders)->additional(['summary' => $summary]);
    }

    public function show(Request $r, Order $order)
    {
        $this->authorizeView($r, $order);

        return new OrderResource($order->load(['user', 'products']));
    }

    /** Checkout: TRANSACTION + LOCKING stok + kode referensi. */
    public function store(Request $r)
    {
        $data = $r->validate([
            'items'              => 'required|array|min:1|max:50',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.qty'        => 'required|integer|min:1|max:1000',
        ]);

        // gabungkan product_id yang dobel -> [product_id => total qty]
        $wanted = collect($data['items'])->groupBy('product_id')->map(fn ($g) => $g->sum('qty'));

        $order = DB::transaction(function () use ($wanted, $r) {
            // kunci baris produk (urut id supaya tidak deadlock)
            $products = Product::whereIn('id', $wanted->keys())->orderBy('id')->lockForUpdate()->get()->keyBy('id');

            $total = 0;
            $lines = [];
            foreach ($wanted as $id => $qty) {
                $p = $products[$id];
                if (! $p->is_active) {
                    abort(409, "Produk {$p->name} tidak tersedia");
                }
                if ($p->stock < $qty) {
                    abort(409, "Stok {$p->name} tidak cukup (sisa {$p->stock})");
                }
                $total += $p->price * $qty;
                $lines[$id] = ['qty' => $qty, 'price' => $p->price];
            }

            $order = Order::create([
                'code'    => ReferenceCode::next('ORD'),
                'user_id' => $r->user()->id,
                'total'   => $total,
                'status'  => 'pending',
            ]);
            $order->products()->attach($lines);            // isi pivot order_items

            foreach ($wanted as $id => $qty) {
                $products[$id]->decrement('stock', $qty);  // kurangi stok
            }

            return $order;
        });

        return (new OrderResource($order->load(['user', 'products'])))->response()->setStatusCode(201);
    }

    /** User membatalkan order MILIKNYA yang masih pending. */
    public function cancel(Request $r, Order $order)
    {
        if ($order->user_id !== $r->user()->id) {
            return response()->json(['message' => 'Forbidden. Ini bukan order Anda.'], 403);
        }

        return new OrderResource($this->transition($order, 'cancelled')->load(['user', 'products']));
    }

    /** ADMIN: ubah status mengikuti state machine. */
    public function updateStatus(Request $r, Order $order)
    {
        $data = $r->validate(['status' => 'required|in:paid,completed,cancelled']);

        return new OrderResource($this->transition($order, $data['status'])->load(['user', 'products']));
    }

    private function transition(Order $order, string $to): Order
    {
        return DB::transaction(function () use ($order, $to) {
            $o = Order::lockForUpdate()->findOrFail($order->id);   // cek ulang status setelah dikunci

            if (! $o->canTransitionTo($to)) {
                abort(409, "Order berstatus {$o->status}, tidak bisa diubah ke {$to}");
            }
            if ($to === 'cancelled') {                             // kembalikan stok
                foreach ($o->products as $p) {
                    Product::lockForUpdate()->find($p->id)->increment('stock', $p->pivot->qty);
                }
            }
            if ($to === 'paid') {
                $o->paid_at = now();
            }
            $o->status = $to;
            $o->save();

            return $o;
        });
    }

    private function authorizeView(Request $r, Order $order): void
    {
        if (! $r->user()->isAdmin() && $order->user_id !== $r->user()->id) {
            abort(403, 'Forbidden. Ini bukan order Anda.');
        }
    }
}
