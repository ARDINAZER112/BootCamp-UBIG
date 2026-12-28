<?php

namespace App\Http\Controllers;

use App\Models\Page;
use App\Models\PageSection;
use App\Models\SectionFieldValue;
use App\Models\Template;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class SectionController extends Controller
{
    // D1: Add Section to Page
    public function store(Request $request, string $slug)
    {
        $page = $this->ownedPage($request, $slug);

        $data = $this->check($request->all(), [
            'template_id' => 'required|integer|exists:templates,id',
            'position' => 'required|integer|min:1',
            'name' => 'nullable|string',
        ]);

        $template = Template::with('fields')->find($data['template_id']);
        $position = min((int) $data['position'], $page->sections()->count() + 1);

        $section = DB::transaction(function () use ($page, $template, $data, $position) {
            // geser section yang berada di posisi tersebut ke bawah
            PageSection::where('page_id', $page->id)
                ->where('position', '>=', $position)
                ->increment('position');

            return PageSection::create([
                'name' => $data['name'] ?? $template->name,
                'page_id' => $page->id,
                'template_id' => $template->id,
                'position' => $position,
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Section added successful',
            'data' => [
                'id' => $section->id,
                'page_id' => $section->page_id,
                'template_id' => $section->template_id,
                'position' => $section->position,
                'template' => [
                    'id' => $template->id,
                    'name' => $template->name,
                    'slug' => $template->slug,
                ],
                'fields' => $this->fieldsOf($section),
                'created_at' => $section->created_at,
                'updated_at' => $section->updated_at,
            ],
        ], 201);
    }

    // D2: Update Section Field Values
    public function updateFields(Request $request, string $slug, string $sectionId)
    {
        $page = $this->ownedPage($request, $slug);
        $section = $this->ownedSection($page, $sectionId);

        $data = $this->check($request->all(), [
            'fields' => 'required|array|min:1',
            'fields.*.field_id' => [
                'required',
                'integer',
                Rule::exists('template_fields', 'id')->where('template_id', $section->template_id),
            ],
            'fields.*.value' => 'present|nullable|string',
        ]);

        DB::transaction(function () use ($section, $data) {
            foreach ($data['fields'] as $item) {
                SectionFieldValue::updateOrCreate(
                    [
                        'page_section_id' => $section->id,
                        'template_field_id' => $item['field_id'],
                    ],
                    ['value' => $item['value']]
                );
            }
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Section fields updated successful',
            'data' => [
                'id' => $section->id,
                'page_id' => $section->page_id,
                'template_id' => $section->template_id,
                'position' => $section->position,
                'fields' => $this->fieldsOf($section),
            ],
        ], 200);
    }

    public function reorder(Request $request, string $slug)
    {
        $page = $this->ownedPage($request, $slug);

        if (!$request->has('sections') && $request->has('section_ids')) {
            $request->merge(['sections' => $request->input('section_ids')]);
        }

        $all = PageSection::where('page_id', $page->id)
            ->orderBy('position')
            ->pluck('id')
            ->all();

        $data = $this->check($request->all(), [
            'sections' => 'required|array|min:1',
            'sections.*' => ['integer', 'distinct', Rule::in($all)],
        ]);

        $ids = array_map('intval', $data['sections']);
        $final = array_merge($ids, array_values(array_diff($all, $ids)));

        DB::transaction(function () use ($final) {
            foreach ($final as $index => $id) {
                PageSection::where('id', $id)->update(['position' => $index + 1]);
            }
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Sections reordered successful',
        ], 200);
    }

    // D4: Remove Section from Page
    public function destroy(Request $request, string $slug, string $sectionId)
    {
        $page = $this->ownedPage($request, $slug);
        $section = $this->ownedSection($page, $sectionId);

        DB::transaction(function () use ($page, $section) {
            $position = $section->position;

            $section->fieldValues()->delete();
            $section->delete();

            // rapikan urutan setelah ada yang dihapus
            PageSection::where('page_id', $page->id)
                ->where('position', '>', $position)
                ->decrement('position');
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Section removed successful',
        ], 200);
    }

    // ---------- helper ----------

    private function ownedPage(Request $request, string $slug): Page
    {
        $page = Page::where('slug', $slug)->first();

        if (!$page) {
            $this->fail('Not found', 404);
        }
        if ($page->user_id !== $request->user()->id) {
            $this->fail('Forbidden access', 403);
        }

        return $page;
    }

    private function ownedSection(Page $page, string $sectionId): PageSection
    {
        $section = PageSection::where('page_id', $page->id)
            ->where('id', $sectionId)
            ->first();

        if (!$section) {
            $this->fail('Not found', 404);
        }

        return $section;
    }

    private function fieldsOf(PageSection $section)
    {
        $section->loadMissing('template.fields');
        $values = $section->fieldValues()->pluck('value', 'template_field_id');

        return $section->template->fields->map(fn($f) => [
            'id' => $f->id,
            'name' => $f->name,
            'slug' => $f->name,
            'type' => $f->type,
            'value' => $values->get($f->id),
        ])->values();
    }

    private function check(array $input, array $rules): array
    {
        $validator = Validator::make($input, $rules);

        if ($validator->fails()) {
            throw new HttpResponseException(response()->json([
                'status' => 'error',
                'message' => 'Invalid field',
                'errors' => $validator->errors(),
            ], 422));
        }

        return $validator->validated();
    }

    private function fail(string $message, int $code): never
    {
        throw new HttpResponseException(response()->json([
            'status' => 'error',
            'message' => $message,
        ], $code));
    }
}

use App\Http\Controllers\SectionController;

Route::post('/pages/{slug}/sections', [SectionController::class, 'store']);
Route::put('/pages/{slug}/sections/reorder', [SectionController::class, 'reorder']);
Route::put('/pages/{slug}/sections/{sectionId}/fields', [SectionController::class, 'updateFields']);
Route::delete('/pages/{slug}/sections/{sectionId}', [SectionController::class, 'destroy']);