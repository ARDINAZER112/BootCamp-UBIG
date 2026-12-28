<?php

namespace App\Http\Controllers;

use App\Models\Page;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class PageController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $page = Page::where('user_id', $request->user()->id)->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Get all pages successful',
            'data' => [
                'pages' => $page,
            ],
        ], 200);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'title' => 'required|string',
            'slug' => ['required', 'string', 'unique:pages,slug', 'regex:/^[a-z0-9-]+$/'],
            'summary' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return $this->invalid($validator);
        }

        $page = Page::create([
            'user_id' => $request->user()->id,
            'title' => $request->title,
            'slug' => $request->slug,
            'summary' => $request->summary ?? '',
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Page created successful',
            'data' => $page,
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, string $slug)
    {
        $page = Page::where('slug', $slug)->first();

        if (!$page) {
            return $this->notFound();
        }
        if ($page->user_id !== $request->user()->id) {
            return $this->forbidden();
        }

        $page->load('sections.template.fields', 'sections.fieldValues');

        $section = $page->sections->map(function ($section) {
            $values = $section->fieldValues->pluck('value', 'template_field_id');
            return [
                'id' => $section->id,
                'position' => $section->position,
                'template' => [
                    'id' => $section->template->id,
                    'name' => $section->template->name,
                    'slug' => $section->template->slug,
                ],
                'fields' => $section->template->fields->map(fn($f) => [
                    'id' => $f->id,
                    'name' => $f->name,
                    'slug' => $f->name,
                    'type' => $f->type,
                    'value' => $f->value->get($f->id),
                ])->values(),
            ];
        })->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Get page successful',
            'data' => [
                'id' => $page->id,
                'user_id' => $page->user_id,
                'title' => $page->title,
                'slug' => $page->slug,
                'summary' => $page->summary,
                'sections' => $section,
                'created_at' => $page->created_at,
                'updated_at' => $page->updated_at,
            ],
        ], 200);

    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $slug)
    {
        $page = Page::where('slug', $slug)->first();

        if (!$page)
            return $this->notFound();
        if ($page->user_id !== $request->user()->id)
            return $this->forbidden();

        $validator = Validator::make($request->all(), [
            'title' => 'sometimes|string',
            'slug' => [
                'sometimes',
                'string',
                'regex:/^[a-z0-9-]+$/',
                Rule::unique('pages', 'slug')->ignore($page->id),
            ],
            'summary' => 'sometimes|nullable|string',
        ]);

        if ($validator->fails()) {
            return $this->invalid($validator);
        }

        $data = $request->only(['title', 'slug', 'summary']);
        if (array_key_exists('summary', $data))
            $data['summary'] = $data['summary'] ?? '';

        $page->update($data);

        return response()->json([
            'status' => 'success',
            'message' => 'Page updated successful',
            'data' => [
                'page' => $page->fresh(),
            ],
        ], 200);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, string $slug)
    {
        $page = Page::where('slug', $slug)->first();

        if (!$page)
            return $this->notFound();
        if ($page->user_id !== $request->user()->id)
            return $this->forbidden();

        $page->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Page deleted successful'
        ], 200);
    }

    private function invalid($validator)
    {
        return response()->json([
            'status' => 'error',
            'message' => 'Invalid field',
            'errors' => $validator->errors(),
        ], 422);
    }

    private function notFound()
    {
        return response()->json([
            'status' => 'error',
            'message' => 'Not Found'
        ], 404);
    }

    private function forbidden()
    {
        return response()->json([
            'status' => 'error',
            'message' => 'Forbidden Access'
        ], 403);
    }
}