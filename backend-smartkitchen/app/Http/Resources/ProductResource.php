<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $fallbackById = [
            1 => 'Entrantes',
            2 => 'Comida',
            3 => 'Bebidas',
            4 => 'Postres',
            5 => 'Cafés',
            6 => 'Copas',
        ];

        $categoryName = $this->category?->name;

        return [
            'id' => $this->id,
            'category_id' => $this->category_id,
            'name' => $this->name,
            'description' => $this->description,
            'price' => $this->price,
            'category' => ($categoryName !== null && trim((string) $categoryName) !== '')
                ? $categoryName
                : ($fallbackById[$this->category_id] ?? 'Comida'),
            'image' => $this->image,
            'is_available' => $this->is_available,
        ];
    }
}
