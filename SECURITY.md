# Política de Seguridad — Cuenca Colán E.I.R.L.

## Reporte de Vulnerabilidades
Si identificas una vulnerabilidad en el portal oficial de **Cuenca Colán E.I.R.L. (EO-RS-00208-2021-MINAM)**, repórtala de manera responsable a través de nuestra **Mesa de Partes Digital** (`mesa-de-partes.html`) o mediante los canales oficiales de Gerencia General publicados en el portal.

---

## Medidas de Blindaje Implementadas en el Código
1. **Content-Security-Policy (CSP) y Referrer-Policy** en `index.html` y `mesa-de-partes.html`: restringen la ejecución de scripts, bloquean objetos incrustados (`object-src 'none'`), impiden secuestro de base (`base-uri 'self'`) y limitan conexiones salientes exclusivamente al propio dominio y `https://formsubmit.co`.
2. **Validación estricta de adjuntos (Mesa de Partes Digital):** lista blanca exclusiva de extensiones documentales (`.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.jpg`, `.jpeg`, `.png`, `.zip`, `.rar`), bloqueo de ejecutables/scripts/HTML/SVG (incluidas dobles extensiones), verificación de archivos vacíos, tope de 25 MB y huella de integridad `SHA-256`.
3. **Protección anti-bots y anti-inyección:** campos trampa `_honey`, limitador de frecuencia (`rate-limit` de 15 s por canal), sanitización de caracteres de control/CRLF y validación estricta de URLs (`https://` / `http://`).
4. **Endpoints verificados e inmutabilidad en tiempo de ejecución:** `ColanBackend` y `ColanI18n` están congelados (`Object.freeze`) y solo aceptan destinos `https://formsubmit.co/ajax/...`.
5. **Integridad automatizada en GitHub Actions:** todos los despliegues pasan primero por la validación de sintaxis JS, JSON, CSP, endpoints permitidos y escaneo de secretos antes de publicarse; el flujo `emitir-certificado.yml` sanitiza entradas vía variables de entorno para evitar inyección de comandos.

---

## Checklist Obligatorio al Configurar el Repositorio en GitHub
Una web estática en GitHub Pages **no almacena contraseñas ni bases de datos privadas en el código** (todo archivo servido al navegador es público por naturaleza). Para proteger el repositorio contra modificaciones no autorizadas:

1. **Activa 2FA (autenticación en dos pasos)** en tu cuenta de GitHub.
2. **Protege la rama `main`** (*Settings → Branches → Add branch protection rule*):
   - Marca **Require a pull request before merging**.
   - Marca **Require status checks to pass before merging** y selecciona `security-and-integrity`.
   - Marca **Do not allow bypassing the above settings**.
3. **Reemplaza el correo visible en `data/config.json` por el hash privado de FormSubmit:** tras el primer envío de prueba, FormSubmit enviará un correo con una cadena aleatoria (ej. `https://formsubmit.co/ajax/9a8b7c6d...`). Sustituye los correos en `formSubmitAjaxUrl` y `mesaPartesAjaxUrl` por ese hash para ocultar los buzones ante recolectores de spam.
4. **Habilita HTTPS obligatorio** (*Settings → Pages → Enforce HTTPS*) cuando vincules tu dominio `cuencacolan.pe`.
5. **No subas archivos confidenciales:** nunca guardes claves, DNI/RUC de terceros, contratos privados ni expedientes en el repositorio; los trámites de clientes llegan directamente por correo corporativo sin guardarse en GitHub.
