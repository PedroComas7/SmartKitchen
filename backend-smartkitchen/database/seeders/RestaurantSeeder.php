<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Category;
use App\Models\Product;
use App\Models\Table;
use Illuminate\Support\Facades\Schema;

class RestaurantSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categoryNameColumn = $this->resolveCategoryLabelColumn();

        $categoryIds = [
            'entrantes' => $this->firstOrCreateCategory('Entrantes', $categoryNameColumn),
            'comida' => $this->firstOrCreateCategory('Comida', $categoryNameColumn),
            'bebidas' => $this->firstOrCreateCategory('Bebidas', $categoryNameColumn),
            'postres' => $this->firstOrCreateCategory('Postres', $categoryNameColumn),
            'cafes' => $this->firstOrCreateCategory('Cafés', $categoryNameColumn),
            'copas' => $this->firstOrCreateCategory('Copas', $categoryNameColumn),
        ];

        $products = [
            ['section' => 'entrantes', 'name' => 'Patatas Bravas', 'description' => 'Crujientes con salsa brava casera', 'price' => 6.50, 'image' => 'https://thecookinglab.es/wp-content/uploads/2014/02/patatas-bravas-receta-500x500.jpg'],
            ['section' => 'entrantes', 'name' => 'Croquetas Ibéricas', 'description' => 'Croquetas cremosas de jamón ibérico', 'price' => 7.20, 'image' => 'https://ibericosdebandera.es/wp-content/uploads/2024/05/image-4.png'],
            ['section' => 'comida', 'name' => 'Entrecot a la Parrilla', 'description' => 'Con patatas y pimientos del padrón', 'price' => 18.90, 'image' => 'https://www.demoslavueltaaldia.com/sites/default/files/bife-chorizo-la-parrilla.jpg'],
            ['section' => 'comida', 'name' => 'Paella de Marisco', 'description' => 'Arroz meloso con marisco de temporada', 'price' => 15.80, 'image' => 'https://jetextramar.com/wp-content/uploads/2023/10/receta-de-cigala-para-salteados-scaled.jpg'],
            ['section' => 'bebidas', 'name' => 'Cerveza Artesana', 'description' => '500ml de pura felicidad', 'price' => 4.50, 'image' => 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=400&h=300&fit=crop'],
            ['section' => 'bebidas', 'name' => 'Refresco de Cola', 'description' => 'Lata bien fría 330ml', 'price' => 2.80, 'image' => 'https://static.vecteezy.com/system/resources/previews/011/179/407/non_2x/cola-glass-soft-drink-with-ice-on-wood-table-in-restaurant-background-photo.jpg'],
            ['section' => 'postres', 'name' => 'Tarta de Queso', 'description' => 'Con mermelada de frutos rojos', 'price' => 5.90, 'image' => 'https://yhoyquecomemos.com/wp-content/uploads/2016/06/tarta-de-queso-con-mermelada-de-fresas-sin-horno.jpg'],
            ['section' => 'postres', 'name' => 'Coulant de Chocolate', 'description' => 'Bizcocho caliente con corazón fundente', 'price' => 6.20, 'image' => 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop'],
            ['section' => 'cafes', 'name' => 'Café Solo', 'description' => 'Espresso intenso', 'price' => 1.60, 'image' => 'https://www.teka.com/es-es/wp-content/uploads/sites/2/2022/02/cafe%CC%81-carajillo.jpg'],
            ['section' => 'cafes', 'name' => 'Cappuccino', 'description' => 'Con espuma de leche cremosa', 'price' => 2.30, 'image' => 'https://www.cremashop.eu/content/www.crema.fi/media/brew-guide/cappuccino/illustration_a0843773f8f66f8f73d538ee472e9155.jpeg'],
            ['section' => 'copas', 'name' => 'Gin Tonic Premium', 'description' => 'Ginebra premium con tónica y cítricos', 'price' => 8.50, 'image' => 'https://hips.hearstapps.com/hmg-prod/images/mejores-ginebras-calidad-precio-675b11cb0d4a6.jpg?crop=0.666xw:1.00xh;0.168xw,0&resize=640:*'],
            ['section' => 'copas', 'name' => 'Mojito', 'description' => 'Ron, lima, hierbabuena y azúcar moreno', 'price' => 7.90, 'image' => 'https://cuberspremium.com/wp-content/uploads/2017/07/receta-mojito.jpg'],
        ];

        foreach ($products as $product) {
            Product::firstOrCreate([
                'category_id' => $categoryIds[$product['section']],
                'name' => $product['name'],
            ], [
                'description' => $product['description'],
                'price' => $product['price'],
                'image' => $product['image'] ?? null,
                'is_available' => true,
            ]);
        }

        // Crear un rango base de mesas para usar rutas /mesa/:idMesa
        for ($tableNumber = 1; $tableNumber <= 20; $tableNumber++) {
            Table::firstOrCreate(
                ['table_number' => $tableNumber],
                [
                    'capacity' => $tableNumber <= 6 ? 4 : 2,
                    'qr_token' => "mesa-{$tableNumber}-secret",
                ]
            );
        }
    }

    private function firstOrCreateCategory(string $label, ?string $labelColumn): int
    {
        if ($labelColumn !== null) {
            $category = Category::query()->firstOrCreate([$labelColumn => $label]);
            return $category->id;
        }

        $category = Category::query()->create([]);
        return $category->id;
    }

    private function resolveCategoryLabelColumn(): ?string
    {
        $columns = Schema::getColumnListing('categories');
        $preferred = ['name', 'category_name', 'nombre', 'title', 'categoria', 'label'];

        foreach ($preferred as $candidate) {
            if (in_array($candidate, $columns, true)) {
                return $candidate;
            }
        }

        $excluded = ['id', 'image', 'icon', 'is_active', 'status', 'slug', 'created_at', 'updated_at', 'deleted_at'];

        foreach ($columns as $column) {
            if (!in_array($column, $excluded, true)) {
                return $column;
            }
        }

        return null;
    }
}
