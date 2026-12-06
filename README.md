# MySQL Journey

Simulador de MySQL en el navegador para aprender SQL de a una lección: crear bases y tablas, modificarlas, claves, `INSERT` y `SELECT` (WHERE, BETWEEN, IN, LIKE, IS NULL, operadores lógicos, DISTINCT, ORDER BY, LIMIT/OFFSET). Cada lección tiene explicación, tarea, pista y un botón **Verificar**. Todo corre en el navegador del estudiante: no hay un MySQL real detrás.

- Estudiantes: https://mysql-journey.profe-eliza17.workers.dev/
- Panel docente: https://mysql-journey.profe-eliza17.workers.dev/docente.html

## Archivos

| Archivo | Para qué |
|---|---|
| `public/index.html` | La aplicación de los estudiantes (simulador y las 24 lecciones, en la lista `L`) |
| `public/docente.html` | Panel docente: listas de estudiantes por grupo, avance de cada uno, copiar notas, borrar resultados |
| `worker.js` | El Worker de Cloudflare: sirve `public/` y la API `/api/...` |
| `schema.sql` | Las dos tablas de la base D1 (`students` y `results`) |
| `wrangler.toml` | Configuración del Worker y de la base D1 |

## Cómo funciona el registro

1. En el panel docente se cargan los grupos y sus estudiantes (un nombre por línea).
2. Al abrir la aplicación, si hay grupos cargados, cada estudiante elige su grupo y su nombre. Si no hay grupos, se usa sin registro y el avance queda solo en ese navegador.
3. Cada lección aprobada se guarda en D1 (`results`: grupo, nombre, número de lección, fecha e intentos).
4. El panel docente muestra cuántas aprobó cada uno, el porcentaje, los intentos y la última actividad.

## Puesta en marcha (una sola vez)

```
npx wrangler d1 execute mysql-journey --remote --file=schema.sql
npx wrangler secret put TEACHER_KEY
```

`TEACHER_KEY` es la clave del panel docente. Sin ella, el panel responde «Clave incorrecta».

## Agregar o cambiar lecciones

- Las lecciones están en `public/index.html`, en la lista `L`. Cada una tiene grupo (`g`), título (`t`), datos iniciales (`setup`), explicación (`h`), tarea (`k`), pista (`p`) y la función que verifica (`c`).
- Los resultados se guardan por **número de lección**. Si se inserta una lección en el medio, cambian los números de las siguientes y los resultados viejos quedan apuntando a otra lección: conviene agregarlas **al final**, o borrar los resultados de los grupos desde el panel.
- Si cambia la cantidad de lecciones, actualizar `T` al principio del script de `public/docente.html` (hoy 24): con ese número se calcula el porcentaje.
- Los textos para estudiantes van en forma impersonal («Crear la tabla…», «Verificar con…»), sin voseo ni tuteo.

## Usarlo desde la Carpeta de recursos

La página se deja mostrar dentro de otra (también en modo bloqueado), así que en la Carpeta se agrega como material con el link de arriba y se asigna a una página. El avance de cada estudiante se ve en el panel docente de MySQL Journey.
