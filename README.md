# MySQL Journey

Simulador de MySQL en el navegador para aprender SQL de a una lección: crear bases y tablas, restricciones (PRIMARY KEY simple y compuesta, UNIQUE, DEFAULT, CHECK, FOREIGN KEY), modificarlas con ALTER TABLE, `INSERT`, `UPDATE` y `SELECT` (WHERE, BETWEEN, IN, LIKE, IS NULL, operadores lógicos, DISTINCT, ORDER BY, LIMIT/OFFSET, funciones agregadas, alias, ROUND, operadores aritméticos, funciones de fecha y texto, GROUP BY, HAVING y consultas de varias tablas con coma, INNER JOIN, LEFT JOIN y RIGHT JOIN). Cada lección tiene explicación, tarea, pista y un botón **Verificar**. Todo corre en el navegador del estudiante: no hay un MySQL real detrás.

- Estudiantes: https://mysql-journey.profe-eliza17.workers.dev/
- Panel docente: https://mysql-journey.profe-eliza17.workers.dev/docente.html

## Archivos

| Archivo | Para qué |
|---|---|
| `public/index.html` | La aplicación de los estudiantes (simulador y las 55 lecciones, en la lista `L`) |
| `public/docente.html` | Panel docente: listas de estudiantes por grupo, avance de cada uno, copiar notas, borrar resultados |
| `worker.js` | El Worker de Cloudflare: sirve `public/` y la API `/api/...` |
| `schema.sql` | Las dos tablas de la base D1 (`students` y `results`) |
| `wrangler.toml` | Configuración del Worker y de la base D1 |

## Lecciones y teóricos

Las lecciones siguen el orden de los teóricos DDL-SQL y DML-SQL (Cacciatori e Izquierdo), con sus mismos ejemplos y datos:

| Lecciones | Tema | Teórico |
|---|---|---|
| 1–3 | CREATE DATABASE, USE, DROP DATABASE | DDL |
| 4–9 | CREATE TABLE: tipos, UNIQUE y DEFAULT, CHECK, clave primaria compuesta, claves foráneas con ON DELETE/ON UPDATE | DDL |
| 10–11 | DROP TABLE, tabla referenciada y FOREIGN_KEY_CHECKS | DDL |
| 12–20 | ALTER TABLE: ADD, MODIFY y DROP COLUMN, renombrar columna (RENAME COLUMN y CHANGE), agregar y quitar restricciones (PRIMARY KEY, UNIQUE, FOREIGN KEY con SHOW CREATE TABLE, CHECK), renombrar tabla | DDL |
| 21–29 | INSERT, SELECT, tests (comparación, rango, IN, NULL, LIKE) y operadores lógicos | 1.ª parte |
| 30–32 | DISTINCT, ORDER BY, LIMIT y OFFSET | 2.ª parte |
| 33–39 | Funciones agregadas: COUNT, alias con AS, SUM, AVG y ROUND, MAX y MIN, con WHERE (tabla EMPLEADO) | 3.ª parte |
| 40–42 | Operadores aritméticos en SELECT, UPDATE y WHERE | 3.ª parte |
| 43–45 | Funciones de fecha y texto: YEAR, edad con NOW(), LOWER | 3.ª parte |
| 46–50 | GROUP BY y HAVING (tabla MASCOTAS) | 4.ª parte |
| 51–55 | Consultas multitabla: coma y WHERE, INNER, LEFT y RIGHT JOIN (MATERIAS y PROFESORES) | 5.ª parte |

El simulador respeta `only_full_group_by` de MySQL 8 (errores 1055 y 1140), da el error 1111 si se usa una función agregada en el WHERE y el 1052 si una columna es ambigua entre dos tablas. En DDL controla los CHECK (error 3819), las claves foráneas (1452 al insertar y 3730 al borrar la tabla referenciada, salvo con `FOREIGN_KEY_CHECKS = 0`) y la clave primaria (1062 y 1068), y pone a las restricciones sin nombre los mismos nombres que MySQL (`tabla_ibfk_1`, `tabla_chk_1`), visibles con `SHOW CREATE TABLE`.

## Cómo funciona el registro

1. En el panel docente se cargan los grupos y sus estudiantes (un nombre por línea).
2. Al abrir la aplicación, si hay grupos cargados, cada estudiante elige su grupo y su nombre. Si no hay grupos, se usa sin registro y el avance queda solo en ese navegador.
3. Cada lección aprobada se guarda en D1 (`results`: grupo, nombre, número de lección, fecha e intentos).
4. El panel docente muestra cuántas aprobó cada uno, el porcentaje, la nota sobre 10, los errores (veces que tocó «Verificar» sin que estuviera bien, antes de aprobar) y la última actividad. Con **Evaluar** se elige qué lecciones cuentan para la nota: todas, un grupo de lecciones (Bases de datos, Crear tablas…) o un tramo «de la … a la …». «Copiar notas» copia nombre, porcentaje y nota del tramo elegido.

## Puesta en marcha (una sola vez)

```
npx wrangler d1 execute mysql-journey --remote --file=schema.sql
npx wrangler secret put TEACHER_KEY
```

`TEACHER_KEY` es la clave del panel docente. Sin ella, el panel responde «Clave incorrecta».

## Agregar o cambiar lecciones

- Las lecciones están en `public/index.html`, en la lista `L`. Cada una tiene grupo (`g`), título (`t`), datos iniciales (`setup`), explicación (`h`), tarea (`k`), pista (`p`) y la función que verifica (`c`).
- Los resultados se guardan por **número de lección**. Si se inserta una lección en el medio, cambian los números de las siguientes y los resultados viejos quedan apuntando a otra lección: conviene agregarlas **al final**, o borrar los resultados de los grupos desde el panel.
- Si cambia la cantidad de lecciones, actualizar `T` al principio del script de `public/docente.html` (hoy 55): con ese número se calcula el porcentaje.
- Los textos para estudiantes van en forma impersonal («Crear la tabla…», «Verificar con…»), sin voseo ni tuteo.

## Usarlo desde la Carpeta de recursos

MySQL Journey es una herramienta aparte; en la Carpeta se agrega como **material** (en el cuaderno de Base de Datos), con la dirección `https://mysql-journey.profe-eliza17.workers.dev/` y, en **🔌 Herramienta con registro**:

- **Pasarle el grupo y el nombre del estudiante:** la Carpeta abre `…/?grupo=<grupo>&nombre=<nombre>` y MySQL Journey entra directo con ese nombre, sin la ventana de elegir. Si el estudiante no estaba en sus listas, se anota solo (por eso no hace falta cargar las listas en el panel docente cuando se usa desde la Carpeta). Abierta suelta, sin esos datos, sigue preguntando el nombre como siempre.
- **Dirección de las calificaciones:** `https://mysql-journey.profe-eliza17.workers.dev/api/carpeta/resultados`, con la **clave** del panel docente (`TEACHER_KEY`).

`/api/carpeta/resultados` devuelve una nota sobre 10 por **grupo de lecciones** (el campo `g` de cada lección: Bases de datos, Crear tablas, Borrar tablas, Modificar tablas, Insertar datos…): las aprobadas de ese grupo sobre las que tiene, llevadas a 10 (mínimo 1). Quien no aprobó ninguna de un grupo no tiene nota ahí. Los grupos se leen solos de la lista `L` de `public/index.html`, así que al agregar lecciones no hay que tocar el Worker. Responde con CORS solo en esa dirección, y siempre pide la clave en el encabezado `x-key`.
