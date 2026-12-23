<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            MajorDepartementSeeder::class,
            CourseSeeder::class,
            ModuleSeeder::class,
            // The Short Dialogues lesson, question, and answer
            // seeders arrive in the next slice. The old lesson,
            // question, and answer seeders still reference the
            // removed demo courses.
            // LessonSeeder::class,
            // QuestionSeeder::class,
            // AnswerSeeder::class,
            ChallengeSeeder::class,
            // LearningPathSeeder::class, // references the removed demo courses
            BadgeSeeder::class,
            AvatarSeeder::class,
        ]);

        if (User::query()->where('email', 'test@example.com')->doesntExist()) {
            User::factory()->create([
                'name' => 'Test User',
                'email' => 'test@example.com',
            ]);
        }

        if (User::query()->where('email', 'admin@itera.ac.id')->doesntExist()) {
            User::query()->create([
                'name' => 'Admin INCITE',
                'email' => 'admin@itera.ac.id',
                'password' => Hash::make('password'),
                'role' => 'admin',
                'email_verified_at' => now(),
            ]);
        }
    }
}
