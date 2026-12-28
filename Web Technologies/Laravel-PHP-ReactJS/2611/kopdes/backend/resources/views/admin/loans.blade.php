@extends('admin.layout')
@section('title', 'Pinjaman')
@section('content')
<h2>Pengajuan Pinjaman</h2>
<form method="GET" style="margin-bottom:12px">
  <select name="status" onchange="this.form.submit()">
    <option value="">Semua status</option>
    @foreach(['pending','approved','rejected','disbursed','paid'] as $st)
      <option value="{{ $st }}" @selected(request('status') === $st)>{{ $st }}</option>
    @endforeach
  </select>
</form>

<table>
  <tr><th>Kode</th><th>Anggota</th><th>Nominal</th><th>Tenor</th><th>Status</th><th>Aksi</th></tr>
  @forelse($loans as $loan)
    <tr>
      <td>{{ $loan->code }}</td>
      <td>{{ $loan->user->name }}</td>
      <td>Rp {{ number_format($loan->amount, 0, ',', '.') }}</td>
      <td>{{ $loan->tenor_months }} bln</td>
      <td><span class="badge {{ $loan->status }}">{{ $loan->status }}</span></td>
      <td>
        @foreach(\App\Models\Loan::TRANSITIONS[$loan->status] as $to)
          @continue($to === 'paid')   {{-- pelunasan dilakukan anggota --}}
          <form method="POST" action="/admin/loans/{{ $loan->id }}/status" class="inline">
            @csrf
            <input type="hidden" name="status" value="{{ $to }}">
            @if($to === 'rejected')<input type="hidden" name="note" value="Ditolak admin">@endif
            <button class="{{ $to === 'rejected' ? 'red' : '' }}">{{ $to }}</button>
          </form>
        @endforeach
      </td>
    </tr>
  @empty
    <tr><td colspan="6">Tidak ada data</td></tr>
  @endforelse
</table>
<div style="margin-top:12px">{{ $loans->links('pagination::simple-default') }}</div>
@endsection
