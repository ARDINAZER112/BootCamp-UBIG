@extends('admin.layout')
@section('title', 'Dashboard')
@section('content')
<h2>Ringkasan Koperasi</h2>
<div class="grid">
  <div class="card"><small>Anggota</small><b>{{ $s['members'] }}</b></div>
  <div class="card"><small>Produk (stok menipis: {{ $s['low_stock'] }})</small><b>{{ $s['products'] }}</b></div>
  <div class="card"><small>Total Penjualan</small><b>Rp {{ number_format($s['sales_total'], 0, ',', '.') }}</b></div>
  <div class="card"><small>Total Simpanan</small><b>Rp {{ number_format($s['savings_total'], 0, ',', '.') }}</b></div>
</div>

<h2>Order per Status</h2>
<table>
  <tr><th>Status</th><th>Jumlah</th><th>Total</th></tr>
  @forelse($s['orders_by_status'] as $st => $row)
    <tr><td><span class="badge {{ $st }}">{{ $st }}</span></td><td>{{ $row['count'] }}</td><td>Rp {{ number_format($row['total'], 0, ',', '.') }}</td></tr>
  @empty <tr><td colspan="3">Belum ada order</td></tr> @endforelse
</table>

<h2>Pinjaman per Status</h2>
<table>
  <tr><th>Status</th><th>Jumlah</th><th>Nominal</th></tr>
  @forelse($s['loans_by_status'] as $st => $row)
    <tr><td><span class="badge {{ $st }}">{{ $st }}</span></td><td>{{ $row['count'] }}</td><td>Rp {{ number_format($row['amount'], 0, ',', '.') }}</td></tr>
  @empty <tr><td colspan="3">Belum ada pinjaman</td></tr> @endforelse
</table>

<h2>Produk Terlaris</h2>
<table>
  <tr><th>Produk</th><th>Terjual</th><th>Omzet</th></tr>
  @forelse($s['top_products'] as $p)
    <tr><td>{{ $p['name'] }}</td><td>{{ $p['qty'] }}</td><td>Rp {{ number_format($p['revenue'], 0, ',', '.') }}</td></tr>
  @empty <tr><td colspan="3">-</td></tr> @endforelse
</table>

<h2>Omzet per Kategori</h2>
<table>
  <tr><th>Kategori</th><th>Omzet</th></tr>
  @forelse($s['sales_by_category'] as $c)
    <tr><td>{{ $c['name'] }}</td><td>Rp {{ number_format($c['revenue'], 0, ',', '.') }}</td></tr>
  @empty <tr><td colspan="2">-</td></tr> @endforelse
</table>
@endsection
