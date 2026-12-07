<?php

namespace App\Http\Controllers;

use App\Models\Libro;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class LibroController extends Controller
{
    public function index(): JsonResponse
    {
        $libros = Libro::orderBy('created_at', 'desc')->get();

        return response()->json($libros);
    }

    public function show(string $id): JsonResponse
    {
        $libro = Libro::find($id);

        if (! $libro) {
            return response()->json([
                'message' => 'Libro no encontrado.',
            ], 404);
        }

        return response()->json($libro);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'titulo' => ['required', 'string', 'min:1', 'max:200'],
            'autor' => ['required', 'string', 'min:1', 'max:150'],
            'categoria' => ['nullable', 'string', 'max:100'],
            'anio' => ['nullable', 'integer', 'min:1000', 'max:2100'],
            'editorial' => ['nullable', 'string', 'max:150'],
            'descripcion' => ['nullable', 'string', 'max:1000'],
            'disponible' => ['nullable', 'boolean'],
        ], [
            'titulo.required' => 'El título del libro es requerido.',
            'autor.required' => 'El autor del libro es requerido.',
            'anio.integer' => 'El año debe ser un número entero.',
        ]);

        $libro = Libro::create([
            'titulo' => trim($validated['titulo']),
            'autor' => trim($validated['autor']),
            'categoria' => trim((string) ($validated['categoria'] ?? '')) ?: 'General',
            'anio' => isset($validated['anio']) ? (int) $validated['anio'] : null,
            'editorial' => trim((string) ($validated['editorial'] ?? '')),
            'descripcion' => trim((string) ($validated['descripcion'] ?? '')),
            'disponible' => array_key_exists('disponible', $validated)
                ? (bool) $validated['disponible']
                : true,
        ]);

        return response()->json($libro, 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $libro = Libro::find($id);

        if (! $libro) {
            return response()->json([
                'message' => 'Libro no encontrado.',
            ], 404);
        }

        $validated = $request->validate([
            'titulo' => ['sometimes', 'required', 'string', 'min:1', 'max:200'],
            'autor' => ['sometimes', 'required', 'string', 'min:1', 'max:150'],
            'categoria' => ['nullable', 'string', 'max:100'],
            'anio' => ['nullable', 'integer', 'min:1000', 'max:2100'],
            'editorial' => ['nullable', 'string', 'max:150'],
            'descripcion' => ['nullable', 'string', 'max:1000'],
            'disponible' => ['nullable', 'boolean'],
        ], [
            'titulo.required' => 'El título del libro es requerido.',
            'autor.required' => 'El autor del libro es requerido.',
            'anio.integer' => 'El año debe ser un número entero.',
        ]);

        if (array_key_exists('titulo', $validated)) {
            $libro->titulo = trim($validated['titulo']);
        }
        if (array_key_exists('autor', $validated)) {
            $libro->autor = trim($validated['autor']);
        }
        if (array_key_exists('categoria', $validated)) {
            $libro->categoria = trim((string) ($validated['categoria'] ?? '')) ?: 'General';
        }
        if (array_key_exists('anio', $validated)) {
            $libro->anio = $validated['anio'] !== null ? (int) $validated['anio'] : null;
        }
        if (array_key_exists('editorial', $validated)) {
            $libro->editorial = trim((string) ($validated['editorial'] ?? ''));
        }
        if (array_key_exists('descripcion', $validated)) {
            $libro->descripcion = trim((string) ($validated['descripcion'] ?? ''));
        }
        if (array_key_exists('disponible', $validated)) {
            $libro->disponible = (bool) $validated['disponible'];
        }

        $libro->save();

        return response()->json($libro);
    }

    public function destroy(string $id): JsonResponse
    {
        $libro = Libro::find($id);

        if (! $libro) {
            return response()->json([
                'message' => 'Libro no encontrado.',
            ], 404);
        }

        $libro->delete();

        return response()->json([
            'message' => 'Libro eliminado correctamente.',
        ]);
    }

    public function catalogoExterno(): JsonResponse
    {
        $urls = array_values(array_unique(array_filter([
            env('LIBROS_API_URL'),
            'http://127.0.0.1:8001/api/libros',
            'http://host.containers.internal:8001/api/libros',
            'http://host.docker.internal:8001/api/libros',
        ])));

        foreach ($urls as $url) {
            try {
                $response = Http::connectTimeout(1)->timeout(2)->acceptJson()->get($url);

                if ($response->successful()) {
                    return response()->json([
                        'status' => 'success',
                        'source' => $url,
                        'data' => $response->json(),
                    ]);
                }
            } catch (\Throwable) {
                // Intentamos la siguiente URL disponible
            }
        }

        return response()->json([
            'status' => 'error',
            'message' => 'No se pudo conectar con la API externa de Libros (puerto 8001).',
        ], 502);
    }
}
