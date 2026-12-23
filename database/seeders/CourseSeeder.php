<?php

namespace Database\Seeders;

use App\Enums\Category;
use App\Models\Course;
use Illuminate\Database\Seeder;

class CourseSeeder extends Seeder
{
    /**
     * Seed the Short Dialogues course. Lesson, duration, and point
     * aggregates stay at their planned values until the lesson
     * seeder fills the outline in a later slice.
     */
    public function run(): void
    {
        $now = now()->toDateTimeString();

        Course::insert([
            [
                'id' => 1,
                'title' => 'Short Dialogues',
                'slug' => 'short-dialogues',
                'category' => Category::ListeningComprehension->value,
                'short_description' => 'Master TOEFL short dialogues: last-line focus, synonyms, negatives, functions, contrary meanings, and idiomatic language.',
                'long_description' => "This course covers the seventeen short-dialogue skills from the Longman TOEFL listening section. You will work through the strategy for each skill, then practise with one TOEFL exercise per skill, grouped exercises, and cumulative reviews.\n\nThe six modules move from the foundations (the last line, synonyms, similar sounds) through who/what/where questions, negatives, language functions, contrary meanings, and finally two- and three-part verbs and idioms.",
                'image_url' => null,
                'status' => 'published',
                'total_duration' => 0,
                'modules_count' => 6,
                'lessons_count' => 45,
                'total_points' => 0,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);
    }
}
