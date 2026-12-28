<?php

namespace App\Http\Controllers;

use App\Models\Template;
use Illuminate\Http\Request;

class TemplateController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $templates = Template::with('fields')->get()
            ->map(fn($t) => $this->format($t))
            ->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Get all templates successful',
            'data' => ['Template' => $templates],
        ], 200);
    }

    /**
     * Display the specified resource.
     */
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

    private function format(Template $template)
    {
        return [
            'id' => $template->id,
            'name' => $template->name,
            'slug' => $template->slug,
            'fields' => [
                'id' => $template->fields,
                'template_id' => $template->fields,
                'name' => $template->fields,
                'slug' => $template->fields,
                'type' => $template->fields,
            ]
        ];
    }

}
