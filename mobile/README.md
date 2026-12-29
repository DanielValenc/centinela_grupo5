# App de Centinela

App en React Native y Expo, con TypeScript.

## Pantallas

- Mapa: la casa del residente y su nivel de riesgo (TG-39).
- Avisos: lista de avisos del residente (TG-41).

Por ahora usan datos de prueba (`src/data`).

## Niveles de riesgo

El servicio de Alertas envía el nivel en inglés (`riskLevel`) y la app lo traduce con
`src/utils/nivelRiesgo.ts`:

| Llega | La app muestra |
| --- | --- |
| `low` | bajo |
| `medium` | medio |
| `high` | alto |

Un valor desconocido da error: nunca se muestra como "bajo", porque sería decir que la casa está
bien sin saberlo. Todavía no llama al servicio; el dato de prueba está en `src/data/vivienda.json`.

## Cómo ejecutarla

```bash
cd mobile
npm ci
npm run web
```

## Pruebas y revisión de tipos

```bash
npm test
npx tsc --noEmit
```
