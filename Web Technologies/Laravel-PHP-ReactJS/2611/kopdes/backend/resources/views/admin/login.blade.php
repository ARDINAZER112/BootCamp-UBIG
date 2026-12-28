<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Login Admin - Kopdes Merah Putih</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fdf8ee;font-family:system-ui,Arial,sans-serif}
  form{background:#fff;padding:28px;border-radius:12px;border:1px solid #e7dfcb;width:340px;border-top:6px solid #14532d}
  h2{margin:0 0 4px;color:#14532d}p{margin:0 0 16px;color:#6b7280;font-size:14px}
  input{width:100%;padding:10px;margin:6px 0 12px;border:1px solid #e7dfcb;border-radius:6px;box-sizing:border-box}
  button{width:100%;padding:10px;background:#166534;color:#fff;border:0;border-radius:6px;cursor:pointer}
  .err{background:#fee2e2;padding:8px;border-radius:6px;font-size:13px;margin-bottom:10px}
</style>
</head>
<body>
<form method="POST" action="/admin/login">
  @csrf
  <h2>Kopdes Merah Putih</h2><p>Login Admin Dashboard (session)</p>
  @error('email')<div class="err">{{ $message }}</div>@enderror
  <label>Email</label><input type="email" name="email" value="{{ old('email') }}" required>
  <label>Password</label><input type="password" name="password" required>
  <button>Masuk</button>
</form>
</body>
</html>
