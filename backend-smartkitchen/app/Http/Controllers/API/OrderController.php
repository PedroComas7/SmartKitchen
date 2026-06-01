<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\Table;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*' => ['integer', 'exists:products,id'],
            'total' => ['nullable', 'numeric', 'min:0'],
            'table_id' => ['nullable', 'integer', 'min:1'],
        ]);

        $requestedTable = $validated['table_id'] ?? null;

        if ($requestedTable !== null) {
            $table = Table::query()
                ->where('table_number', (int) $requestedTable)
                ->orWhere('id', (int) $requestedTable)
                ->first();

            if ($table === null) {
                return response()->json([
                    'message' => 'La mesa seleccionada no existe.',
                ], 422);
            }

            $tableId = $table->id;
        } else {
            $tableId = Table::query()->value('id');
        }

        if ($tableId === null) {
            return response()->json([
                'message' => 'No hay mesas creadas para registrar el pedido.',
            ], 422);
        }

        $order = DB::transaction(function () use ($validated, $tableId) {
            $items = collect($validated['items']);
            $quantities = $items->countBy();
            $products = Product::query()
                ->whereIn('id', $quantities->keys())
                ->get()
                ->keyBy('id');

            $calculatedTotal = $quantities->sum(function ($quantity, $productId) use ($products) {
                return (float) $products[(int) $productId]->price * (int) $quantity;
            });

            $order = new Order();
            $order->table_id = $tableId;
            $order->status = 'pending';
            $order->total_amount = $validated['total'] ?? $calculatedTotal;
            $order->save();

            foreach ($quantities as $productId => $quantity) {
                $product = $products[(int) $productId];

                $order->products()->attach((int) $productId, [
                    'quantity' => (int) $quantity,
                    'unit_price' => (float) $product->price,
                    'notes' => null,
                ]);
            }

            return $order;
        });

        return response()->json([
            'message' => '¡Pedido recibido en cocina!',
            'order_id' => $order->id,
        ], 201);
    }
    public function index()
    {
        // Cargamos los pedidos pendientes con sus productos
        return Order::with('products')
            ->where('status', 'pending')
            ->orderBy('created_at', 'desc')
            ->get();
    }

    public function updateStatus(Request $request, Order $order)
    {
        $validated = $request->validate([
            'status' => ['required', 'string'],
        ]);

        $requestedStatus = $validated['status'];
        $normalizedStatus = $requestedStatus === 'completed' ? 'served' : $requestedStatus;

        $allowedStatuses = ['pending', 'cooking', 'ready', 'served', 'paid'];

        if (!in_array($normalizedStatus, $allowedStatuses, true)) {
            return response()->json([
                'message' => 'Estado no válido.',
            ], 422);
        }

        $order->status = $normalizedStatus;
        $order->save();

        return response()->json(['message' => 'Estado actualizado']);
    }
}
