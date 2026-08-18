# 🎬 Biblioteca Multimedia de Piter

Catálogo web interactivo de mi colección multimedia en Plex.

## 📊 Contenido

| Tipo | Cantidad |
|------|----------|
| 🎬 Películas | ~289 |
| 📺 Series | ~10 (162 episodios) |
| 🎵 Artistas | ~75 (3200+ canciones) |
| 📹 Otros vídeos | ~24 |

## 🚀 Funcionalidades

- **Búsqueda en tiempo real** por título, director, actor o cualquier texto
- **Filtros** por tipo (películas, series, música, otros) y género
- **Ordenación** por título, año o valoración
- **Vista de detalles** con sinopsis, reparto, calificaciones y más
- **Diseño responsivo** (mobile-first)
- **Actualización automática** mensual via GitHub Actions

## ⚙️ Configuración

### Requisitos

- Python 3.11+
- Acceso al servidor Plex (con token válido)
- GitHub account (para Pages)

### Variables de Entorno (GitHub Secrets)

| Secret | Descripción |
|--------|-------------|
| `PLEX_URL` | URL del servidor Plex (ej: `http://192.168.0.12:32400`) |
| `PLEX_TOKEN` | Token de autenticación de Plex |

### Obtener el Token de Plex

1. Abre tu servidor Plex en el navegador: `http://TU_IP:32400/web`
2. Inicia sesión con tu cuenta de Plex
3. Abre la consola del navegador (F12)
4. Ve a **Application → Local Storage → plex.tv**
5. Copia el valor de `myPlexToken`

### Configurar GitHub Secrets

1. Ve a tu repositorio en GitHub
2. **Settings → Secrets and variables → Actions**
3. Haz clic en **New repository secret**
4. Añade `PLEX_URL` con la URL de tu servidor
5. Añade `PLEX_TOKEN` con tu token de Plex

### Activar GitHub Pages

1. Ve a **Settings → Pages**
2. En **Source**, selecciona **Deploy from a branch**
3. Selecciona la rama `main`
4. Haz clic en **Save**

### Ejecutar Manualmente

1. Ve a la pestaña **Actions** del repositorio
2. Selecciona **"Actualizar Catálogo Plex"**
3. Haz clic en **Run workflow**

## 📁 Estructura

```
biblioteca-piter/
├── index.html          # Página principal
├── styles.css          # Estilos (dark theme)
├── script.js           # Lógica de búsqueda/filtros
├── metadata.json       # Datos extraídos de Plex
├── config.json         # Configuración personalizable
├── extract_metadata.py # Script de extracción
├── assets/
│   ├── covers/         # Carátulas descargadas
│   └── backdrops/      # Fondos descargados
└── .github/
    └── workflows/
        └── update_catalog.yml
```

## 🔧 Solución de Problemas

### "Token inválido"
- Verifica que el token sea correcto
- Genera uno nuevo desde la consola del navegador

### "Servidor no alcanzable"
- Comprueba que Plex esté ejecutándose
- Verifica la IP y puerto del servidor
- Asegúrate de que no hay firewall bloqueando

### GitHub Pages no se actualiza
- Verifica que Pages esté activado en Settings → Pages
- Espera unos minutos tras cada push
- Limpia la caché del navegador (Ctrl+Shift+R)

### No hay contenido en una biblioteca
- El script salta bibliotecas vacías automáticamente
- Verifica que Plex tenga contenido en esa sección

## 📝 Licencia

Uso personal. No distribuir.
