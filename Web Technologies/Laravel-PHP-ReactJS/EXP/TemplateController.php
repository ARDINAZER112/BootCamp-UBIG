<?php

namespace App\Http\Controllers;

use App\Models\Template;

class TemplateController extends Controller
{
    // C1
    public function index()
    {
        $templates = Template::with('fields')->get()
            ->map(fn($t) => $this->format($t))
            ->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Get all templates successful',
            'data' => ['templates' => $templates],
        ], 200);
    }

    // C2
    public function show(string $slug)
    {
        $template = Template::with('fields')->where('slug', $slug)->first();

        if (!$template) {
            return response()->json([
                'status' => 'error',
                'message' => 'Not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Get template successful',
            'data' => $this->format($template),
        ], 200);
    }

    private function format(Template $template): array
    {
        return [
            'id' => $template->id,
            'name' => $template->name,
            'slug' => $template->slug,
            'fields' => $template->fields->map(fn($f) => [
                'id' => $f->id,
                'template_id' => $f->template_id,
                'name' => $f->name,
                'slug' => $f->name,
                'type' => $f->type,
            ])->values(),
        ];
    }
}