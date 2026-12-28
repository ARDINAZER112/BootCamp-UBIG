#!/usr/bin/env bash
# Setup otomatis (Linux/macOS). Butuh: PHP 8.2+, Composer, Node 18+.
# Windows/XAMPP: ikuti langkah manual di README.md
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo ">> 1. Buat project Laravel 11 baru di $ROOT/api"
composer create-project laravel/laravel:^11.0 "$ROOT/api"
cd "$ROOT/api"

echo ">> 2. Pasang Sanctum + routes/api.php"
php artisan install:api --no-interaction

echo ">> 3. Salin kode Kopdes (menimpa bootstrap/app.php, routes, migration users)"
cp -r "$ROOT/backend/." .

echo ">> 4. Migrasi + seed"
php artisan migrate:fresh --seed

echo ">> 5. Install frontend"
cd "$ROOT/frontend" && cp -n .env.example .env && npm install

echo
echo "SELESAI. Jalankan:"
echo "  (terminal 1)  cd api && php artisan serve        -> http://localhost:8000"
echo "  (terminal 2)  cd frontend && npm run dev          -> http://localhost:5173"
