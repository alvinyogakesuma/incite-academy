<?php

namespace Database\Seeders;

use App\Models\Module;
use Illuminate\Database\Seeder;

class ModuleSeeder extends Seeder
{
    /**
     * Seed the six Short Dialogues modules in book order. The
     * lesson counts are the planned outline totals; the actual
     * lesson rows arrive with the lesson seeder.
     */
    public function run(): void
    {
        $now = now()->toDateTimeString();

        Module::insert([
            ['id' => 1, 'course_id' => 1, 'title' => 'Strategies', 'order_index' => 0, 'lessons_count' => 7, 'total_points' => 0, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 2, 'course_id' => 1, 'title' => 'Who, What, Where', 'order_index' => 1, 'lessons_count' => 8, 'total_points' => 0, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 3, 'course_id' => 1, 'title' => 'Negatives', 'order_index' => 2, 'lessons_count' => 10, 'total_points' => 0, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 4, 'course_id' => 1, 'title' => 'Functions', 'order_index' => 3, 'lessons_count' => 8, 'total_points' => 0, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 5, 'course_id' => 1, 'title' => 'Contrary Meanings', 'order_index' => 4, 'lessons_count' => 6, 'total_points' => 0, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 6, 'course_id' => 1, 'title' => 'Idiomatic Language', 'order_index' => 5, 'lessons_count' => 6, 'total_points' => 0, 'created_at' => $now, 'updated_at' => $now],
        ]);
    }
}
