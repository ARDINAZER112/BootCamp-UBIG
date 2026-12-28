<?php

namespace Tests\Feature;

use App\Models\AvailablePosition;
use App\Models\JobApplyPosition;
use App\Models\JobApplySociety;
use App\Models\JobCategory;
use App\Models\JobVacancy;
use App\Models\Regional;
use App\Models\Society;
use App\Models\Validation;
use App\Models\Validator;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class SocietyJobSeekersApiTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config(['database.default' => 'sqlite']);
        config(['database.connections.sqlite.database' => ':memory:']);

        Schema::create('regionals', function (Blueprint $table) {
            $table->id();
            $table->string('province');
            $table->string('district');
        });

        Schema::create('societies', function (Blueprint $table) {
            $table->id();
            $table->string('id_card_number')->unique();
            $table->string('password');
            $table->string('name');
            $table->date('born_date');
            $table->string('gender');
            $table->text('address');
            $table->unsignedBigInteger('regional_id');
            $table->text('login_tokens')->nullable();
        });

        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('username')->nullable();
            $table->string('password')->nullable();
            $table->string('email')->nullable();
        });

        Schema::create('validators', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->string('role');
            $table->string('name');
        });

        Schema::create('job_categories', function (Blueprint $table) {
            $table->id();
            $table->string('job_category');
        });

        Schema::create('validations', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('job_category_id');
            $table->unsignedBigInteger('society_id');
            $table->unsignedBigInteger('validator_id')->nullable();
            $table->string('status')->default('pending');
            $table->text('work_experience')->nullable();
            $table->text('job_position')->nullable();
            $table->text('reason_accepted')->nullable();
            $table->text('validator_notes')->nullable();
        });

        Schema::create('job_vacancies', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('job_category_id');
            $table->string('company');
            $table->text('address')->nullable();
            $table->text('description')->nullable();
        });

        Schema::create('available_positions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('job_vacancy_id');
            $table->string('position');
            $table->bigInteger('capacity')->default(1);
            $table->bigInteger('apply_capacity')->default(1);
        });

        Schema::create('job_apply_societies', function (Blueprint $table) {
            $table->id();
            $table->text('notes')->nullable();
            $table->date('date');
            $table->unsignedBigInteger('society_id');
            $table->unsignedBigInteger('job_vacancy_id')->nullable();
        });

        Schema::create('job_apply_positions', function (Blueprint $table) {
            $table->id();
            $table->date('date');
            $table->unsignedBigInteger('society_id');
            $table->unsignedBigInteger('job_vacancy_id')->nullable();
            $table->unsignedBigInteger('position_id')->nullable();
            $table->unsignedBigInteger('job_apply_societies_id')->nullable();
            $table->string('status')->default('pending');
        });
    }

    public function test_auth_login_and_logout_flow(): void
    {
        $reg = Regional::create(['province' => 'DKI Jakarta', 'district' => 'Central Jakarta']);
        $society = Society::create([
            'id_card_number' => '20210001',
            'password' => '121212',
            'name' => 'Doni Rianto',
            'born_date' => '1974-10-22',
            'gender' => 'male',
            'address' => 'Ki. Raya Setiabudhi No. 790',
            'regional_id' => $reg->id,
        ]);

        // A1b: Failed login
        $resFailed = $this->postJson('/api/v1/auth/login', [
            'id_card_number' => '20210001',
            'password' => 'wrongpassword',
        ]);
        $resFailed->assertStatus(401)
            ->assertJson(['message' => 'ID Card Number or Password incorrect']);

        // A1a: Success login
        $resLogin = $this->postJson('/api/v1/auth/login', [
            'id_card_number' => '20210001',
            'password' => '121212',
        ]);
        $resLogin->assertStatus(200)
            ->assertJsonStructure([
                'name', 'born_date', 'gender', 'address', 'token',
                'regional' => ['id', 'province', 'district'],
            ]);
        $token = $resLogin->json('token');
        $this->assertEquals(md5('20210001'), $token);

        // A1d: Logout invalid token
        $resLogoutFail = $this->postJson('/api/v1/auth/logout?token=invalidtoken');
        $resLogoutFail->assertStatus(401)
            ->assertJson(['message' => 'Invalid token']);

        // A1c: Logout success
        $resLogout = $this->postJson("/api/v1/auth/logout?token={$token}");
        $resLogout->assertStatus(200)
            ->assertJson(['message' => 'Logout success']);
    }

    public function test_job_categories_endpoint(): void
    {
        JobCategory::create(['job_category' => 'Computing and ICT']);
        JobCategory::create(['job_category' => 'Design, arts and crafts']);

        $res = $this->getJson('/api/v1/job_categories');
        $res->assertStatus(200)
            ->assertJsonCount(2, 'job_categories');
    }

    public function test_validations_and_applications_flow(): void
    {
        $reg = Regional::create(['province' => 'DKI Jakarta', 'district' => 'Central Jakarta']);
        $cat = JobCategory::create(['job_category' => 'Computing and ICT']);
        $society = Society::create([
            'id_card_number' => '20210002',
            'password' => '121212',
            'name' => 'Nilam Sinaga',
            'born_date' => '1998-09-11',
            'gender' => 'female',
            'address' => 'Gg. Sukajadi No. 26',
            'regional_id' => $reg->id,
            'login_tokens' => md5('20210002'),
        ]);
        $token = $society->login_tokens;

        // A2a: Request validation success
        $resVal = $this->postJson("/api/v1/validations?token={$token}", [
            'work_experience' => '3 years experience as Web Developer',
            'job_category_id' => $cat->id,
            'job_position' => 'Web Developer',
            'reason_accepted' => 'Hard worker and skilled in fullstack web development',
        ]);
        $resVal->assertStatus(200)
            ->assertJson(['message' => 'Request data validation sent successful']);

        // A2c: Get validations
        $resGetVal = $this->getJson("/api/v1/validations?token={$token}");
        $resGetVal->assertStatus(200)
            ->assertJsonPath('validation.status', 'pending')
            ->assertJsonPath('validation.job_category_id', $cat->id);

        // Lowongan pekerjaan
        $vacancy = JobVacancy::create([
            'job_category_id' => $cat->id,
            'company' => 'PT. Maju Mundur Sejahtera',
            'address' => 'Jr. Gotong Royong',
            'description' => 'Lowongan pekerjaan IT',
        ]);
        $pos = AvailablePosition::create([
            'job_vacancy_id' => $vacancy->id,
            'position' => 'Web Developer',
            'capacity' => 2,
            'apply_capacity' => 5,
        ]);

        // A3a: Get job vacancies
        $resVacancies = $this->getJson("/api/v1/job_vacancies?token={$token}");
        $resVacancies->assertStatus(200)
            ->assertJsonCount(1, 'vacancies');

        // A3c: Detail job vacancy
        $resVacancy = $this->getJson("/api/v1/job_vacancies/{$vacancy->id}?token={$token}");
        $resVacancy->assertStatus(200)
            ->assertJsonPath('vacancy.company', 'PT. Maju Mundur Sejahtera')
            ->assertJsonPath('vacancy.available_position.0.apply_count', 0);

        // A4c: Cannot apply before validation accepted
        $resApplyFail = $this->postJson("/api/v1/applications?token={$token}", [
            'vacancy_id' => $vacancy->id,
            'positions' => [$pos->id],
            'notes' => 'I am interested',
        ]);
        $resApplyFail->assertStatus(401)
            ->assertJson(['message' => 'Your data validator must be accepted by validator before']);

        // Set status accepted
        Validation::where('society_id', $society->id)->update(['status' => 'accepted']);

        // A4a: Apply for job success
        $resApply = $this->postJson("/api/v1/applications?token={$token}", [
            'vacancy_id' => $vacancy->id,
            'positions' => [$pos->id],
            'notes' => 'I am interested',
        ]);
        $resApply->assertStatus(200)
            ->assertJson(['message' => 'Applying for job successful']);

        // A4e: Cannot apply 2x for same vacancy
        $resApply2nd = $this->postJson("/api/v1/applications?token={$token}", [
            'vacancy_id' => $vacancy->id,
            'positions' => [$pos->id],
            'notes' => 'Apply again',
        ]);
        $resApply2nd->assertStatus(401)
            ->assertJson(['message' => 'Application for a job can only be once']);

        // A4f: Get all applications
        $resApplies = $this->getJson("/api/v1/applications?token={$token}");
        $resApplies->assertStatus(200)
            ->assertJsonCount(1, 'vacancies')
            ->assertJsonPath('vacancies.0.company', 'PT. Maju Mundur Sejahtera')
            ->assertJsonPath('vacancies.0.position.0.position', 'Web Developer')
            ->assertJsonPath('vacancies.0.position.0.apply_status', 'pending');
    }
}

