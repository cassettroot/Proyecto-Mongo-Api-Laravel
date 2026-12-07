<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $nombre = trim((string) ($request->input('name') ?? $request->input('nombre') ?? ''));
        $request->merge(['name' => $nombre]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'email' => ['required', 'email', 'max:150'],
            'password' => ['required', 'string', 'min:4', 'max:100'],
        ], [
            'name.required' => 'El campo nombre es requerido.',
            'email.required' => 'El campo correo es requerido.',
            'email.email' => 'Ingresa un correo electrónico válido.',
            'password.required' => 'El campo contraseña es requerido.',
            'password.min' => 'La contraseña debe tener al menos 4 caracteres.',
        ]);

        $email = strtolower(trim($validated['email']));

        if (User::where('email', $email)->exists()) {
            return response()->json([
                'message' => 'Ya existe una cuenta registrada con ese correo.',
            ], 422);
        }

        $plainToken = Str::random(60);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $email,
            'password' => Hash::make($validated['password']),
            'api_token' => hash('sha256', $plainToken),
        ]);

        return response()->json([
            'message' => 'Usuario registrado correctamente.',
            'token' => $plainToken,
            'user' => $this->formatUser($user),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ], [
            'email.required' => 'El campo correo es requerido.',
            'email.email' => 'Ingresa un correo electrónico válido.',
            'password.required' => 'El campo contraseña es requerido.',
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::where('email', $email)->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Correo o contraseña incorrectos.',
            ], 401);
        }

        $plainToken = Str::random(60);
        $user->api_token = hash('sha256', $plainToken);
        $user->save();

        return response()->json([
            'message' => 'Inicio de sesión exitoso.',
            'token' => $plainToken,
            'user' => $this->formatUser($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $this->resolveUserFromToken($request);

        if (! $user) {
            return response()->json([
                'message' => 'No autenticado.',
            ], 401);
        }

        return response()->json([
            'user' => $this->formatUser($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $this->resolveUserFromToken($request);

        if ($user) {
            $user->api_token = null;
            $user->save();
        }

        return response()->json([
            'message' => 'Sesión cerrada correctamente.',
        ]);
    }

    public function showByName(string $nombre): JsonResponse
    {
        $user = User::where('name', $nombre)->first();

        if (! $user) {
            return response()->json([
                'message' => 'Usuario no encontrado.',
            ], 404);
        }

        return response()->json([
            'user' => $this->formatUser($user),
        ]);
    }

    private function resolveUserFromToken(Request $request): ?User
    {
        $token = $request->bearerToken();

        if (! $token) {
            return null;
        }

        return User::where('api_token', hash('sha256', $token))->first();
    }

    private function formatUser(User $user): array
    {
        return [
            'id' => (string) ($user->id ?? $user->_id),
            'nombre' => $user->name,
            'name' => $user->name,
            'email' => $user->email,
            'created_at' => $user->created_at,
        ];
    }
}
