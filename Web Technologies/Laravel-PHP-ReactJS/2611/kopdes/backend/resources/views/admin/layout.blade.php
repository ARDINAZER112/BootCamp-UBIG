<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>@yield('title', 'Admin') - Kopdes Merah Putih</title>
<style>
  :root{--g:#14532d;--g2:#166534;--gold:#f59e0b;--red:#b91c1c;--bg:#fdf8ee;--line:#e7dfcb}
  *{box-sizing:border-box}body{margin:0;font-family:system-ui,Segoe UI,Arial,sans-serif;background:var(--bg);color:#1f2937}
  header{background:var(--g);color:#fff;padding:14px 24px;display:flex;align-items:center;gap:20px;border-bottom:4px solid var(--gold)}
  header h1{font-size:18px;margin:0;flex:1}header a{color:#fde68a;text-decoration:none;margin-right:12px}
  main{max-width:1100px;margin:24px auto;padding:0 16px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-bottom:20px}
  .card{background:#fff;border:1px solid var(--line);border-radius:10px;padding:16px}
  .card small{color:#6b7280}.card b{display:block;font-size:22px;margin-top:4px;color:var(--g2)}
  table{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden}
  th,td{padding:9px 12px;text-align:left;border-bottom:1px solid var(--line);font-size:14px}th{background:#f3ecd7}
  .badge{padding:2px 9px;border-radius:99px;font-size:12px;background:#e5e7eb}
  .pending{background:#fef3c7}.approved,.paid,.completed{background:#dcfce7}.rejected,.cancelled{background:#fee2e2}.disbursed{background:#dbeafe}
  button,.btn{background:var(--g2);color:#fff;border:0;border-radius:6px;padding:6px 12px;cursor:pointer;font-size:13px}
  button.red{background:var(--red)}input,select{padding:8px;border:1px solid var(--line);border-radius:6px}
  .ok{background:#dcfce7;padding:10px;border-radius:8px;margin-bottom:12px}.err{background:#fee2e2;padding:10px;border-radius:8px;margin-bottom:12px}
  form.inline{display:inline}h2{color:var(--g)}
</style>
</head>
<body>
<header>
  <h1>Kopdes Merah Putih - Admin</h1>
  <nav><a href="/admin">Dashboard</a><a href="/admin/loans">Pinjaman</a></nav>
  <form method="POST" action="/admin/logout" class="inline">@csrf<button class="red">Keluar</button></form>
</header>
<main>
  @if(session('ok'))<div class="ok">{{ session('ok') }}</div>@endif
  @if(session('error'))<div class="err">{{ session('error') }}</div>@endif
  @yield('content')
</main>
</body>
</html>
