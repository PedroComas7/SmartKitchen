<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Http\Resources\ProductResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class ProductController extends Controller
{
    public function index()
    {
        // Traemos los productos cargando la relación 'category' para evitar errores
        $products = Product::with('category')->where('is_available', true)->get();
        
        // Devolvemos la colección transformada por el Resource
        return ProductResource::collection($products);
    }

    public function adminIndex()
    {
        $products = Product::query()
            ->with('category')
            ->orderByDesc('id')
            ->get()
            ->map(function (Product $product) {
                $categoryName = $this->resolveCategoryName(
                    $product->category_id,
                    $product->category?->name
                );

                return [
                    'id' => $product->id,
                    'category_id' => $product->category_id,
                    'category' => $categoryName,
                    'name' => $product->name,
                    'description' => $product->description,
                    'price' => $product->price,
                    'image' => $product->image,
                    'is_available' => (bool) $product->is_available,
                ];
            });

        return response()->json(['data' => $products]);
    }

    public function categories()
    {
        $columns = Schema::getColumnListing('categories');
        $possibleLabelColumns = ['name', 'category_name', 'nombre', 'title', 'label'];
        $labelColumn = collect($possibleLabelColumns)->first(fn ($column) => in_array($column, $columns, true));

        $query = Category::query()->select('id');

        if ($labelColumn !== null) {
            $query->addSelect($labelColumn)->orderBy($labelColumn);
        } else {
            $query->orderBy('id');
        }

        $categories = $query->get()->map(function (Category $category) use ($labelColumn) {
            $name = $labelColumn ? ($category->{$labelColumn} ?? null) : null;

            return [
                'id' => $category->id,
                'name' => $this->resolveCategoryName($category->id, $name),
            ];
        });

        return response()->json(['data' => $categories]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'price' => ['required', 'numeric', 'min:0'],
            'image' => ['nullable', 'string', 'max:500'],
            'is_available' => ['nullable', 'boolean'],
        ]);

        $product = new Product();
        $product->category_id = $validated['category_id'];
        $product->name = $validated['name'];
        $product->description = $validated['description'] ?? null;
        $product->price = $validated['price'];
        $product->image = $validated['image'] ?? null;
        $product->is_available = $validated['is_available'] ?? true;
        $product->save();

        $product->load('category');

        return response()->json([
            'message' => 'Producto creado correctamente.',
            'data' => [
                'id' => $product->id,
                'category_id' => $product->category_id,
                'category' => $this->resolveCategoryName($product->category_id, $product->category?->name),
                'name' => $product->name,
                'description' => $product->description,
                'price' => $product->price,
                'image' => $product->image,
                'is_available' => (bool) $product->is_available,
            ],
        ], 201);
    }

    public function update(Request $request, Product $product)
    {
        $validated = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'price' => ['required', 'numeric', 'min:0'],
            'image' => ['nullable', 'string', 'max:500'],
            'is_available' => ['required', 'boolean'],
        ]);

        $product->category_id = $validated['category_id'];
        $product->name = $validated['name'];
        $product->description = $validated['description'] ?? null;
        $product->price = $validated['price'];
        $product->image = $validated['image'] ?? null;
        $product->is_available = $validated['is_available'];
        $product->save();

        $product->load('category');

        return response()->json([
            'message' => 'Producto actualizado correctamente.',
            'data' => [
                'id' => $product->id,
                'category_id' => $product->category_id,
                'category' => $this->resolveCategoryName($product->category_id, $product->category?->name),
                'name' => $product->name,
                'description' => $product->description,
                'price' => $product->price,
                'image' => $product->image,
                'is_available' => (bool) $product->is_available,
            ],
        ]);
    }

    public function destroy(Product $product)
    {
        $product->delete();

        return response()->json([
            'message' => 'Producto eliminado correctamente.',
        ]);
    }

    private function resolveCategoryName(?int $categoryId, ?string $rawName): string
    {
        if ($rawName !== null && trim($rawName) !== '') {
            return $rawName;
        }

        $fallbackById = [
            1 => 'Entrantes',
            2 => 'Comida',
            3 => 'Bebidas',
            4 => 'Postres',
            5 => 'Cafés',
            6 => 'Copas',
        ];

        return $fallbackById[$categoryId] ?? 'Sin nombre';
    }
}