# Calculadora de Déficit y Volumen Calórico

Página web interactiva en español para conocer las calorías diarias requeridas según el objetivo nutricional (**déficit calórico**, **mantenimiento** o **volumen calórico**), separando los criterios biométricos individuales:

1. **Sexo biológico** (Hombre / Mujer)
2. **Edad** (15 – 90 años)
3. **Altura** (130 – 225 cm)
4. **Peso actual** (35 – 200 kg)
5. **Nivel de actividad física diaria** (Sedentario a Muy activo)

## Características principales

- **Ecuaciones metabólicas validadas**: Mifflin-St Jeor (estándar clínico por defecto) y Harris-Benedict revisada (Roza y Shizgal, 1984).
- **Protocolos de Déficit y Volumen**: Ajuste de intensidad (ligero, moderado/ideal y avanzado/intenso) con estimación de ritmo semanal en kg y balance energético semanal.
- **Desglose matemático por criterio**: Muestra exactamente cuántas calorías aporta o resta cada parámetro (peso, altura, edad y sexo) a la Tasa Metabólica Basal (TMB).
- **Distribución de macronutrientes**: Cálculo orientativo de proteínas, carbohidratos y grasas esenciales adaptado al peso corporal y objetivo activo.
- **Alertas de seguridad nutricional**: Avisos orientativos cuando un déficit calórico desciende del umbral mínimo recomendado.

## Estructura del proyecto

- `index.html` — Estructura semántica HTML5 en español.
- `index.css` — Sistema de diseño en CSS puro (Vanilla CSS) adaptable a dispositivos móviles y escritorio.
- `app.js` — Lógica reactiva de cálculo metabólico y sincronización de controles en JavaScript puro.

## Uso local

Abre directamente `index.html` en cualquier navegador moderno o sirve el directorio con un servidor estático:

```bash
python3 -m http.server 8000
```