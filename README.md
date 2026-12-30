# Retro

Tu semana, tu gente y vos. Propone un gesto por vez, guarda lo que pasó y una vez por semana te ayuda a mirar para atrás.

## Cómo está hecho

- **App** (`public/`): PWA sin framework ni compilación. Guarda primero en el teléfono y sincroniza después, así que funciona sin conexión.
- **Motor** (`public/motor.js`): funciones puras que deciden qué proponer, qué frase usar y cuándo avisar. Lo comparten la app, el widget, los avisos y la IA.
- **Funciones** (`api/`): `retro` y `contar` (IA por Vercel AI Gateway, con la identidad del deploy), `widget` (solo lectura) y `avisos` (Web Push).
- **Base** (`supabase/`): Postgres con seguridad por fila. Se entra con código de invitación.

No hay claves secretas en el repo ni en las variables de entorno. La clave de Supabase que aparece en el código es la pública.

## Probar en local

```
npm install
npm test        # motor, base real en memoria, cifrado de avisos
npm run dev     # http://localhost:4173, código de invitación: PRUEBA
```

El entorno local usa las migraciones reales sobre Postgres en memoria, con login e IA simulados.

## Publicar

Cada push a `main` publica en Vercel. Los cambios de base van como una migración nueva en `supabase/migrations/`.
