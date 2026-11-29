# Observatorio local

El panel muestra el clima, la hora local y las recomendaciones de ropa que entrega `weatherLocalSpring` para Buenos Aires, Ciudad de México, Madrid y Santiago de Chile. Permite comparar temperaturas, ver su evolución y consultar las capturas guardadas. El interruptor **Claro / Oscuro** está arriba a la derecha y recuerda tu elección en el navegador.

## Dónde está el proyecto y cómo arrancarlo

En este equipo, la carpeta del proyecto es `F:\workspace\workspace-intellij\IA\demo-codex-mcp`. Puedes pegar esa ruta en el Explorador de archivos o abrir la carpeta completa como proyecto en IntelliJ. Es la raíz del monorepo, donde están este README y [package.json](package.json).

Si ya instalaste las dependencias y configuraste la base, puedes arrancar desde PowerShell con estos dos comandos.

```powershell
Set-Location 'F:\workspace\workspace-intellij\IA\demo-codex-mcp'
npm.cmd run dev
```

Ese comando levanta la web y el backend en la misma terminal. Abre el panel y pulsa **Actualizar datos** para consultar el MCP. Usa `Ctrl+C` en la terminal para detener ambos servicios. [Abrir el panel](http://127.0.0.1:5173/)

### Primera instalación

1. Usa Node.js 22 con npm y una instalación de Java compatible con el JAR de `weatherLocalSpring`. En este equipo el proyecto se probó con Node.js 22.14.0 y Java 25.
2. Desde la raíz instala las dependencias de la web y del backend en un solo paso.

   ```powershell
   npm.cmd install
   ```

3. Si falta `apps/api/.env`, créalo a partir del archivo de ejemplo.

   ```powershell
   Copy-Item .\apps\api\.env.example .\apps\api\.env
   ```

   Abre `apps/api/.env` y coloca la ruta a Java y al archivo JAR que contiene el servidor MCP. Estas son las rutas configuradas en este equipo. En otro equipo, reemplázalas por las rutas de esa instalación. El archivo JAR está en el proyecto hermano `springai-mcp-stdio-server`.

   ```dotenv
   WEATHER_MCP_COMMAND=F:\java\jdk25coretto.0.4_10\bin\java.exe
   WEATHER_MCP_JAR=F:\workspace\workspace-intellij\IA\springai-mcp-stdio-server\target\springai-mcp-stdio-server-0.0.1-SNAPSHOT.jar
   ```

4. Crea la base de datos, aplica la migración que define la tabla y genera el cliente con el que el backend se conecta a SQLite. Después, arranca la aplicación.

   ```powershell
   npm.cmd run db:setup
   npm.cmd run dev
   ```

### Arrancar la web y el backend por separado

Si quieres ver los mensajes de cada servicio por separado, abre dos terminales en la raíz. Ejecuta un comando en cada una.

```powershell
npm.cmd run dev -w @weather/api
```

```powershell
npm.cmd run dev -w @weather/web
```

## Puertos y formas de acceso

| Servicio | Puerto | Cómo acceder |
|---|---:|---|
| Web React con Vite | `5173` | [Panel en el navegador](http://127.0.0.1:5173/). Si Vite usa otro puerto porque está ocupado, muestra la dirección en la terminal. |
| API Express | `3001` | [Historial en formato JSON](http://127.0.0.1:3001/api/snapshots). |
| Prisma Studio | `5555` | [Visor de la base](http://127.0.0.1:5555/). Se arranca por separado con el comando de la sección de SQLite. |
| Vista previa de la web compilada | `4173` | [Vista previa de Vite](http://127.0.0.1:4173/). Se arranca por separado. |
| SQLite | — | Se abre el archivo local `apps/api/prisma/weather.db`. |
| MCP `weatherLocalSpring` | — | Express ejecuta el JAR de Java y se comunica con él por entrada y salida estándar (`stdio`). No necesita una URL ni un puerto fijo. |

Las direcciones `127.0.0.1` se abren en el mismo equipo donde corre el proyecto. Vite reenvía las solicitudes de la web que empiezan por `/api` a Express en el puerto `3001`.

| Ruta de Express | Qué hace |
|---|---|
| `GET /api/snapshots` | Lee SQLite y devuelve las ciudades y las últimas 30 capturas por ciudad. Es la consulta que carga el panel al abrirse. |
| `POST /api/refresh` | Consulta el MCP y guarda una fila por ciudad en una sola operación de base de datos. Devuelve las filas guardadas. Es la solicitud que envía **Actualizar datos** y no requiere un cuerpo. |

Si quieres hacer las mismas solicitudes desde PowerShell, estos comandos leen el historial y generan una nueva captura, respectivamente.

```powershell
Invoke-RestMethod http://127.0.0.1:3001/api/snapshots
Invoke-RestMethod -Method Post http://127.0.0.1:3001/api/refresh
```

## Qué hace cada parte

| Tecnología | Para qué se usa | Dónde mirar |
|---|---|---|
| npm workspaces | Agrupa la web y el backend en un solo repositorio y permite arrancarlos desde la raíz. | [package.json](package.json) |
| React | Dibuja el panel, las tablas, la comparación de temperaturas y el gráfico de evolución por ciudad. | [apps/web/src/main.jsx](apps/web/src/main.jsx) |
| Vite | Sirve la web mientras desarrollas y genera los archivos compilados. | [apps/web/vite.config.js](apps/web/vite.config.js) |
| Express | Recibe las solicitudes del panel y coordina las consultas al MCP y a la base. | [apps/api/src/index.js](apps/api/src/index.js) |
| Prisma | Define la tabla y proporciona los métodos que Express usa para leer y guardar las capturas. | [apps/api/prisma/schema.prisma](apps/api/prisma/schema.prisma) |
| SQLite | Guarda las capturas en un archivo en este equipo. | `apps/api/prisma/weather.db` |

En cada actualización, Express llama a `getWeather`, `getCityTime` y `getWeatherRecommendation`. Para que el MCP encuentre los datos de Ciudad de México y Santiago de Chile, el backend los consulta como `Ciudad de Mexico DF` y `Santiago`. SQLite guarda el texto de las respuestas y la temperatura en un campo numérico para los gráficos. Si falta el valor numérico, queda como `NULL` y el panel muestra un guion. El gráfico de evolución necesita al menos dos capturas con temperatura para la ciudad seleccionada.

## Abrir SQLite y ver los registros

La base se crea en `apps/api/prisma/weather.db`. En el modelo de Prisma, `file:./weather.db` es una ruta relativa a `schema.prisma`. SQLite llama `main` a la base principal del archivo. Para abrirla necesitas la ruta y permisos de lectura sobre el archivo. **No hay usuario, contraseña ni clave de ingreso al esquema, y SQLite no usa un puerto.**

Puedes abrir el archivo desde un visor SQLite o usar Prisma Studio, una interfaz que ya viene con Prisma. Desde la raíz ejecuta el siguiente comando en otra terminal.

```powershell
npm.cmd exec -w @weather/api -- prisma studio --hostname 127.0.0.1 --port 5555 --browser none
```

Abre Studio en el navegador y selecciona **Snapshot** para ver las filas. Puedes detener Studio con `Ctrl+C` en su terminal. [Abrir Prisma Studio](http://127.0.0.1:5555/)

### Metadata de la tabla `Snapshot`

Cada fila guarda una ciudad en una actualización. Las cuatro filas creadas en una actualización comparten el mismo `capturedAt`.

| Columna | Tipo SQLite | ¿Admite NULL? | Valor por defecto | Qué guarda |
|---|---|---|---|---|
| `id` | `INTEGER` | No | — | Clave primaria autoincremental de la fila. |
| `city` | `TEXT` | No | — | Nombre que se muestra en el panel. |
| `capturedAt` | `DATETIME` | No | `CURRENT_TIMESTAMP` | Fecha y hora en UTC cuando el backend realizó la captura. |
| `temperature` | `REAL` | Sí | — | Temperatura en grados Celsius. |
| `weather` | `TEXT` | No | — | Respuesta de clima del MCP. |
| `localTime` | `TEXT` | No | — | Hora de la ciudad y diferencia respecto a UTC tal como las devuelve el MCP. |
| `recommendation` | `TEXT` | No | — | Recomendación de ropa del MCP. |

`Snapshot` tiene un índice compuesto no único llamado `Snapshot_city_capturedAt_idx` sobre `(city, capturedAt)` para consultar el historial por ciudad. La tabla no tiene claves foráneas. La hora y las recomendaciones se almacenan con el clima en la misma fila. [SQL de creación](apps/api/prisma/migrations/20261128000000_init/migration.sql)

La base incluye dos tablas que se gestionan automáticamente. `_prisma_migrations` registra las migraciones aplicadas y `sqlite_sequence` mantiene el contador de IDs autoincrementales.

Si tu visor tiene editor SQL, puedes consultar la metadata y contar las filas por ciudad.

```sql
SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name;

PRAGMA table_info('Snapshot');
PRAGMA index_list('Snapshot');
PRAGMA index_info('Snapshot_city_capturedAt_idx');
PRAGMA foreign_key_list('Snapshot');

SELECT city, COUNT(*) AS capturas, COUNT(temperature) AS con_temperatura
FROM Snapshot
GROUP BY city
ORDER BY city;
```

En la base de este equipo, la fila de prueba `id = 12` es de Santiago de Chile. Guarda `22 °C`, la hora local `29/11/2026 00:17:25 UTC-03:00` y la recomendación de usar ropa ligera y una chaqueta delgada para la tarde.

## Compilar la web y probarla

Desde la raíz, ejecuta lo siguiente para generar los archivos de la web en `apps/web/dist` y abrir una vista previa local. Mantén el backend encendido en `3001` para que la vista previa pueda consultar los datos.

```powershell
npm.cmd run build
npm.cmd exec -w @weather/web -- vite preview --host 127.0.0.1 --port 4173 --strictPort
```

[Abrir la vista previa](http://127.0.0.1:4173/)

## Si algo falla

| Qué ves | Qué revisar |
|---|---|
| La web no abre | Comprueba que `npm.cmd run dev` esté activo y usa la URL que Vite imprime en la terminal. |
| El panel no puede leer el historial | Abre [la URL de la API](http://127.0.0.1:3001/api/snapshots). Si Express está arriba y falta la tabla, ejecuta `npm.cmd run db:setup` desde la raíz. |
| **Actualizar datos** devuelve un error | Revisa las rutas a Java y al JAR en `apps/api/.env` y los mensajes de la terminal del backend. Reinicia el backend si cambiaste el archivo. |
| Una captura antigua muestra un guion en la temperatura | Esa fila se guardó con `NULL`. Pulsa **Actualizar datos** para consultar el MCP y guardar una nueva captura. |

## Imagenes del paso a paso que hizo al generar todo el proyecto y como se comsumio los tokens de open Ia:

1. ![img.png](img.png)
2. ![img_1.png](img_1.png)
3. ![img_2.png](img_2.png)
4. ![img_3.png](img_3.png)
5. ![img_4.png](img_4.png)
6. ![img_5.png](img_5.png)
7. ![img_6.png](img_6.png)
8. agregar botón de cambio de tema: ![img_7.png](img_7.png)
9. ![img_8.png](img_8.png)


## Pasandole el repo de git hub: lo subió a mi repositorio solo dandole la orden
![img_9.png](img_9.png)

## Consumo final desde que se inicio la solicitud de la creción del proyecto hasta el último commit
![img_10.png](img_10.png)