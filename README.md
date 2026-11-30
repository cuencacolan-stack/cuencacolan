# Cuenca Colán E.I.R.L. — Portal Oficial EO-RS MINAM

Portal web institucional bilingüe (**ES / EN**) de **Cuenca Colán E.I.R.L.** (`RUC 20607829749` · `EO-RS-00208-2021-MINAM`), con portales dedicados para **Empresas**, **Gobierno (OCP)** y **Mesa de Partes Digital + Quejas y Reclamos** (adjuntos de hasta 25 MB y verificación SHA-256).

---

## Puesta en Marcha en GitHub Pages

1. **Activar GitHub Pages:** En tu repositorio (`https://github.com/cuencacolan-stack/cuencacolan`), ve a **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. **Activar envío de formularios (una sola vez):** Abre el sitio publicado en HTTPS y envía un formulario de prueba. Confirma el enlace único de activación de FormSubmit en el buzón principal de Mesa de Partes. A partir de ese momento todos los formularios notificarán simultáneamente a los 3 correos corporativos.
3. **Opcional — Hash privado de FormSubmit:** Coloca el hash aleatorio de FormSubmit en `data/config.json` → `"formSubmitHash"`.
4. **Proteger la rama `main`:** Consulta [`SECURITY.md`](./SECURITY.md) para el checklist de seguridad (2FA, Branch Protection y HTTPS obligatorio).

---

## Estructura del Proyecto

```text
├── index.html                           # Portal dual Empresas | Gobierno (ES/EN)
├── mesa-de-partes.html                  # Mesa de Partes Digital (25 MB) + Quejas y Reclamos
├── SECURITY.md                          # Política y checklist de seguridad
├── robots.txt / sitemap.xml             # SEO técnico
├── assets/
│   ├── css/editorial.css                # Paleta 60-30-10 (Blanco · Verde Abeto · Rojo Tomate)
│   ├── img/                             # Logotipos oficiales, sello EO-RS y respaldo siderúrgico
│   ├── js/
│   │   ├── i18n.js                      # Traducción bilingüe nativa ES / EN
│   │   ├── backend.js                   # Correos protegidos + despacho multi-buzón rápido
│   │   ├── app.js                       # Portales, simulador ESG y formularios B2B/OCP
│   │   └── mesa-de-partes.js            # Validación estricta 25 MB + SHA-256 + Cargo Digital
│   └── video/                           # Videos hero duales (Empresas y Gobierno)
├── data/
│   ├── config.json                      # Configuración general y factores del simulador
│   └── certificates.json                # Registro estructurado de certificados
└── .github/
    └── workflows/
        ├── deploy.yml                   # Verificación previa + despliegue a GitHub Pages
        └── validar-datos.yml            # CI de seguridad, CSP, correos protegidos y sintaxis JS
```
