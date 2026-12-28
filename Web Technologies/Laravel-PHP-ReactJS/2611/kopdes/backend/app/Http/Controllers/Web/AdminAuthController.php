<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/** AUTH SESSION-BASED (guard web) -- khusus Admin Dashboard (Blade). */
class AdminAuthController extends Controller
{
    public function showLogin()
    {
        return view('admin.login');
    }

    public function login(Request $r)
    {
        $cred = $r->validate(['email' => 'required|email', 'password' => 'required']);

        // 'role' => 'admin' ikut jadi syarat login: member biasa TIDAK bisa masuk dashboard
        if (Auth::attempt($cred + ['role' => 'admin'], $r->boolean('remember'))) {
            $r->session()->regenerate();          // cegah session fixation

            return redirect()->intended('/admin');
        }

        return back()->withErrors(['email' => 'Kredensial salah atau akun bukan admin'])->onlyInput('email');
    }

    public function logout(Request $r)
    {
        Auth::logout();
        $r->session()->invalidate();
        $r->session()->regenerateToken();

        return redirect()->route('login');
    }
}
