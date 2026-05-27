# 🙏 Ayúdanos a compartir la fe · Zona El Maitén

Landing de la campaña de donaciones para **Trabajo País 2026 – Zona El Maitén**.
Sitio estático sin build con persistencia opcional en Supabase.

```
.
├── index.html          # markup + estilos + lógica
├── salon3d.js          # modelo 3D del salón (Three.js)
├── config.js           # ← editar acá: zona, costos, Supabase
├── vercel.json         # config de deploy
├── logo.png            # logo Trabajo País 2026 (agregar)
└── mapa-elmaiten.png   # mapa de Chile con callout (agregar)
```

---

## 1. Probar localmente

Doble click en `index.html` o serví la carpeta:

```bash
python3 -m http.server 8000
open http://localhost:8000
```

Sin Supabase configurado: las donaciones se guardan en `localStorage` del navegador (cada visitante ve sólo lo suyo). Útil para demos. Para resetear: en consola, `localStorage.clear()`.

---

## 2. Persistencia compartida con Supabase

Supabase = PostgreSQL + REST API + Storage + Auth, todo gratis hasta 500 MB de DB y 1 GB de archivos. Suficiente para esta campaña.

### 2.1 Crear el proyecto

1. Cuenta gratis en [supabase.com](https://supabase.com).
2. **New project** → elegí nombre y región (`South America (São Paulo)` es la más cercana).
3. Esperá ~2 min a que termine de aprovisionar.

### 2.2 Crear la tabla `donantes`

En **SQL Editor** → New query, pegá y ejecutá:

```sql
create table donantes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  monto integer not null,
  categoria text not null,
  pieza_idx integer not null,
  porcentaje integer not null,
  mensaje text,
  comprobante_url text,
  creado timestamptz default now()
);

-- RLS: lectura pública, inserción pública (campaña abierta)
alter table donantes enable row level security;

create policy "leer donantes" on donantes
  for select using (true);

create policy "crear donaciones" on donantes
  for insert with check (true);

-- Permite que el panel admin del sitio borre filas (reset de campaña).
-- Si no querés exponer DELETE al anon key, omití esta policy y reseteá
-- manualmente desde el dashboard de Supabase.
create policy "borrar donaciones" on donantes
  for delete using (true);
```

### 2.3 Crear bucket de comprobantes

1. **Storage** → New bucket → nombre `comprobantes` → ✅ **Public bucket**.
2. Click en el bucket → **Policies** → New policy → "For full customization":
   - **Insert**: target roles `anon, authenticated`, expression `true`.
   - **Select**: target roles `anon, authenticated`, expression `true`.

(O usá las plantillas "Allow public uploads" y "Allow public access".)

### 2.4 Conectar el sitio

En **Settings → API** copiá:
- **Project URL** (ej: `https://abcd1234.supabase.co`)
- **anon public** key (la larga que empieza con `eyJ...`)

Pegalas en `config.js`:

```js
supabase: {
  url: "https://abcd1234.supabase.co",
  anon_key: "eyJhbGciOi...",
},
```

A partir de ese momento todas las donaciones se guardan en la nube y todos los visitantes ven el mismo muro.

### 2.5 Seed inicial (opcional)

Para arrancar con donaciones de muestra (las mismas que están en `config.js → donantes_iniciales`), corré en SQL Editor:

```sql
insert into donantes (nombre, monto, categoria, pieza_idx, porcentaje, mensaje, creado) values
  ('Comunidad El Maitén', 20000,  'ventana',  0, 100, 'Por la luz del salón',           now() - interval '1 day'),
  ('Familia Pérez',       80000,  'techo',    0, 100, null,                              now() - interval '1 day'),
  ('Carpintería del Sur', 90000,  'cercha',   0, 100, '¡Vamos con todo!',                now() - interval '1 day'),
  ('Vecinos de la villa', 150000, 'panel',    0, 100, null,                              now() - interval '2 days'),
  ('Parroquia local',     70000,  'puerta',   0, 100, 'Que entre toda la comunidad',    now() - interval '2 days'),
  ('Ferretería Maitén',   10000,  'barniz',   0, 100, null,                              now() - interval '2 days'),
  ('Constructora Andes',  10000,  'clavos',   0, 100, 'Suerte equipo',                   now() - interval '3 days'),
  ('Anónimo',             20000,  'aislante', 0, 100, null,                              now() - interval '3 days');
```

---

## 3. Deploy a Vercel

### 3.1 Opción A — CLI (más rápida)

```bash
cd /Users/rafael/Documents/Donaciones-El-Maiten
npx vercel
# Seguí los prompts:
#   ? Set up and deploy? Y
#   ? Which scope? (tu cuenta)
#   ? Link to existing project? N
#   ? Project name? donaciones-el-maiten
#   ? Directory? ./
#   ? Override settings? N
npx vercel --prod   # deploy a producción
```

Te devuelve una URL `https://donaciones-el-maiten.vercel.app`.

### 3.2 Opción B — Conectar repo de GitHub

1. Push de la carpeta a un repo en GitHub.
2. En [vercel.com](https://vercel.com) → **Add New → Project** → importar el repo.
3. Framework Preset: **Other** (es estático puro).
4. **Deploy**.

Cada push a `main` redeploya automáticamente.

### 3.3 Dominio custom (opcional)

Project → Settings → Domains → agregar dominio. Vercel maneja DNS y HTTPS automáticamente.

---

## 4. Panel admin (reset de la campaña)

1. Cambiá `admin_password` en `config.js` por una clave tuya.
2. Abrí el sitio con `?admin=1` al final de la URL:
   `https://tu-sitio.vercel.app/?admin=1`
3. Ingresá la clave → botón **Resetear todas las donaciones**.

Esto borra todas las filas de `donantes` + todos los archivos del bucket `comprobantes`. Requiere la policy `for delete using (true)` (ver sección 2.2).

⚠ **Seguridad:** la clave vive en el JS del cliente — es solo una traba de UX. Cualquiera con la `anon_key` puede borrar por API. Si necesitás seguridad real, omití la policy DELETE y reseteá manualmente desde el dashboard de Supabase (`delete from donantes;` + borrar bucket).

---

## 5. Personalizar para otra zona

Todo está parametrizado en `config.js`:

- **Identidad**: `zona`, `programa`, `bajada`
- **Categorías**: costo y cantidad de piezas
- **Transferencia**: datos bancarios del modal
- **Donantes seed**: usuarios iniciales (solo si Supabase está vacío)
- **Supabase**: credenciales

No hay que tocar HTML ni JS.

---

## 6. Troubleshooting

| Síntoma | Causa | Fix |
|---|---|---|
| "No se pudieron cargar las donaciones — modo demo" | Credenciales mal en `config.js`, o RLS bloqueando lectura | Verificar URL/anon_key. Confirmar que la policy de SELECT existe. |
| Error 401 al guardar | Falta policy de INSERT | Crear policy `for insert with check (true)` |
| Comprobante no sube | Bucket privado o sin policy | Marcar bucket como Public + agregar policies de INSERT/SELECT |
| Sigue saliendo localStorage | El navegador cacheó `config.js` viejo | Hard reload (cmd+shift+R) o esperar 5 min (Vercel revalida) |
| Donaciones duplicadas en seed | Corriste el seed más de una vez | `delete from donantes;` y volver a correr el seed |

---

🙏 Sitio de uso libre — replicalo editando `config.js`.
