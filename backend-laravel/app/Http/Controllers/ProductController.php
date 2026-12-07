<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function index(): JsonResponse
    {
        $products = Product::orderBy('created_at', 'desc')->get();

        return response()->json($products);
    }

    public function show(string $id): JsonResponse
    {
        $product = Product::find($id);

        if (! $product) {
            return response()->json([
                'message' => 'Producto no encontrado.',
            ], 404);
        }

        return response()->json($product);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:1', 'max:150'],
            'price' => ['required', 'numeric', 'min:0'],
            'description' => ['nullable', 'string', 'max:500'],
            'category' => ['nullable', 'string', 'max:100'],
            'stock' => ['nullable', 'integer', 'min:0'],
        ], [
            'name.required' => 'El nombre del producto es requerido.',
            'price.required' => 'El precio del producto es requerido.',
            'price.numeric' => 'El precio debe ser un número válido.',
            'price.min' => 'El precio no puede ser negativo.',
            'stock.integer' => 'El stock debe ser un número entero.',
            'stock.min' => 'El stock no puede ser negativo.',
        ]);

        $product = Product::create([
            'name' => trim($validated['name']),
            'price' => (float) $validated['price'],
            'description' => isset($validated['description']) ? trim($validated['description']) : '',
            'category' => trim((string) ($validated['category'] ?? '')) ?: 'General',
            'stock' => isset($validated['stock']) ? (int) $validated['stock'] : 0,
        ]);

        return response()->json($product, 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $product = Product::find($id);

        if (! $product) {
            return response()->json([
                'message' => 'Producto no encontrado.',
            ], 404);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'min:1', 'max:150'],
            'price' => ['sometimes', 'required', 'numeric', 'min:0'],
            'description' => ['nullable', 'string', 'max:500'],
            'category' => ['nullable', 'string', 'max:100'],
            'stock' => ['nullable', 'integer', 'min:0'],
        ], [
            'name.required' => 'El nombre del producto es requerido.',
            'price.required' => 'El precio del producto es requerido.',
            'price.numeric' => 'El precio debe ser un número válido.',
            'price.min' => 'El precio no puede ser negativo.',
        ]);

        if (array_key_exists('name', $validated)) {
            $product->name = trim($validated['name']);
        }
        if (array_key_exists('price', $validated)) {
            $product->price = (float) $validated['price'];
        }
        if (array_key_exists('description', $validated)) {
            $product->description = trim((string) ($validated['description'] ?? ''));
        }
        if (array_key_exists('category', $validated)) {
            $product->category = trim((string) ($validated['category'] ?? '')) ?: 'General';
        }
        if (array_key_exists('stock', $validated)) {
            $product->stock = (int) ($validated['stock'] ?? 0);
        }

        $product->save();

        return response()->json($product);
    }

    public function destroy(string $id): JsonResponse
    {
        $product = Product::find($id);

        if (! $product) {
            return response()->json([
                'message' => 'Producto no encontrado.',
            ], 404);
        }

        $product->delete();

        return response()->json([
            'message' => 'Producto eliminado correctamente.',
        ]);
    }
}
