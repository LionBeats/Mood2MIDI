# Mood2MIDI

Generador de progresiones de acordes, melodías y líneas de bajo a partir de un estado de ánimo, con audición en el navegador (Web Audio) y exportación a MIDI (SMF formato 1, 480 PPQ).

**Stack:** Vite · React 19 · TypeScript · Tailwind CSS v4

## Uso

```bash
npm install
npm run dev       # desarrollo
npm run build     # compilación de producción (tsc + vite) → dist/
npm run preview   # servir el build localmente
```

Atajos: `Espacio` reproducir/pausar · `R` nueva variación.

## Despliegue en Vercel

Importa el repositorio en Vercel: se detecta Vite automáticamente (`vercel.json` incluido). Build: `npm run build`, salida: `dist`.

## Estructura

- `src/engine/` motor musical puro (teoría, moods, generador, codificador MIDI, audio)
- `src/state/` estado (store externo), acciones y reproducción
- `src/components/` interfaz

## Correcciones respecto a la versión HTML

- El tempo exportado en el MIDI ahora sigue el BPM actual.
- La armadura de clave del MIDI refleja la tonalidad real (antes siempre 0 alteraciones).
- Cambiar tonalidad, activar/desactivar pistas o ajustar sliders ya no altera la progresión; “Daily Featured” es realmente determinista.
- Deshacer/rehacer restaura parámetros y arreglo de forma coherente.
- “New Melody” / “New Bass” regeneran solo su pista.
