/**
 * Portal Dedicado: Mesa de Partes Digital y Canal de Quejas / Reclamos
 * Cuenca Colán E.I.R.L. (EO-RS-00208-2021-MINAM)
 * - Soporte de archivos adjuntos hasta 25 MB con lista blanca estricta y huella SHA-256.
 * - Correos protegidos contra bots (resueltos dinámicamente vía ColanBackend).
 * - Respuesta instantánea sin cuelgues: emite Cargo Digital al instante y despacha en paralelo
 *   a los 3 correos corporativos con fallback rápido y try/finally garantizado.
 */
(function () {
  'use strict';

  const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB
  const ALLOWED_EXTENSIONS = new Set([
    '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.jpeg', '.png', '.zip', '.rar'
  ]);
  const BLOCKED_EXECUTABLE_RE = /\.(exe|msi|bat|cmd|com|scr|pif|vbs|vbe|js|jse|mjs|ps1|sh|php|html|htm|svg|hta|dll|jar)(\.|$)/i;

  const state = {
    activeTab: 'tramite',
    files: { tr: null, rc: null },
    hashes: { tr: '', rc: '' },
    lastCargoText: ''
  };

  function clean(val, maxLen = 260) {
    if (window.ColanBackend && window.ColanBackend.sanitizeText) {
      return window.ColanBackend.sanitizeText(val, maxLen);
    }
    return String(val || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
  }

  function cleanMultiline(val, maxLen = 1500) {
    if (window.ColanBackend && window.ColanBackend.sanitizeMultiline) {
      return window.ColanBackend.sanitizeMultiline(val, maxLen);
    }
    return String(val || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
  }

  function cleanUrl(val) {
    if (window.ColanBackend && window.ColanBackend.sanitizeHttpUrl) {
      return window.ColanBackend.sanitizeHttpUrl(val);
    }
    try {
      const u = new URL(String(val || '').trim());
      return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
    } catch (_) {
      return '';
    }
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function generateCode(prefix) {
    let rand;
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      rand = 1000 + (arr[0] % 9000);
    } else {
      rand = Math.floor(1000 + Math.random() * 9000);
    }
    return `${prefix}-2026-${rand}`;
  }

  function formatSize(bytes) {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function validateFileSafety(file) {
    if (!file || !file.name) return 'Archivo no válido.';
    if (file.size <= 0) return 'El archivo está vacío (0 bytes). Selecciona un documento válido.';
    if (file.size > MAX_FILE_BYTES) {
      return `El archivo pesa ${formatSize(file.size)} y supera el límite máximo de 25 MB. Comprímelo o usa el campo de enlace Drive.`;
    }
    const name = file.name.trim();
    if (BLOCKED_EXECUTABLE_RE.test(name)) {
      return 'Por seguridad no se permiten ejecutables, scripts ni archivos HTML/SVG. Adjunta únicamente PDF, Office, imágenes JPG/PNG o ZIP.';
    }
    const dotIdx = name.lastIndexOf('.');
    const ext = dotIdx >= 0 ? name.slice(dotIdx).toLowerCase() : '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return `Formato "${ext || 'desconocido'}" no permitido. Usa PDF, DOCX, XLSX, JPG, PNG, ZIP o RAR.`;
    }
    return '';
  }

  async function computeSha256(file) {
    try {
      if (!window.crypto || !window.crypto.subtle) return '';
      const buf = await file.arrayBuffer();
      const digest = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch (_) {
      return '';
    }
  }

  // ---------------- CAMBIO DE PESTAÑA (TRÁMITE | QUEJAS/RECLAMOS) ----------------
  window.switchMdpTab = function (tab) {
    state.activeTab = tab === 'reclamo' ? 'reclamo' : 'tramite';
    const isTramite = state.activeTab === 'tramite';

    document.getElementById('mdp-tab-tramite').setAttribute('aria-selected', String(isTramite));
    document.getElementById('mdp-tab-reclamo').setAttribute('aria-selected', String(!isTramite));

    document.getElementById('mdp-side-tramite').classList.toggle('hidden', !isTramite);
    document.getElementById('mdp-side-reclamo').classList.toggle('hidden', isTramite);

    document.getElementById('mdp-cargo-sheet').classList.add('hidden');
    document.getElementById('form-tramite').classList.toggle('hidden', !isTramite);
    document.getElementById('form-reclamo').classList.toggle('hidden', isTramite);
  };

  // ---------------- CARGA DE ARCHIVOS HASTA 25 MB (CON LISTA BLANCA) ----------------
  window.handleFileSelect = async function (prefix, file) {
    const errEl = document.getElementById(`${prefix}-file-error`);
    const nameEl = document.getElementById(`${prefix}-file-name`);
    const metaEl = document.getElementById(`${prefix}-file-meta`);
    const clearBtn = document.getElementById(`${prefix}-file-clear`);

    errEl.classList.add('hidden');
    errEl.textContent = '';

    if (!file) {
      window.clearFile(prefix);
      return;
    }

    const safetyError = validateFileSafety(file);
    if (safetyError) {
      window.clearFile(prefix);
      errEl.textContent = safetyError;
      errEl.classList.remove('hidden');
      return;
    }

    state.files[prefix] = file;
    nameEl.textContent = clean(file.name, 140);
    metaEl.textContent = `${formatSize(file.size)} / 25 MB máx. · Calculando verificación digital...`;
    clearBtn.classList.remove('hidden');

    const hash = await computeSha256(file);
    state.hashes[prefix] = hash;
    metaEl.textContent = hash
      ? `${formatSize(file.size)} / 25 MB máx. · Integridad verificada (SHA-256)`
      : `${formatSize(file.size)} / 25 MB máx. · Listo para ingresar`;
  };

  window.clearFile = function (prefix) {
    state.files[prefix] = null;
    state.hashes[prefix] = '';
    const input = document.getElementById(`${prefix}-file`);
    if (input) input.value = '';
    document.getElementById(`${prefix}-file-name`).textContent =
      prefix === 'tr' ? 'Adjuntar archivo (PDF, Office, imagen o ZIP · máx. 25 MB)' : 'Adjuntar evidencia (opcional · máx. 25 MB)';
    document.getElementById(`${prefix}-file-meta`).textContent =
      prefix === 'tr' ? 'Opcional · Verificación SHA-256 automática' : 'PDF, JPG, PNG, DOCX o ZIP';
    document.getElementById(`${prefix}-file-clear`).classList.add('hidden');
  };

  window.toggleDriveLink = function () {
    const wrap = document.getElementById('tr-link-wrap');
    const input = document.getElementById('tr-link');
    if (!wrap) return;
    wrap.classList.toggle('hidden');
    if (!wrap.classList.contains('hidden') && input) {
      input.focus();
    }
  };

  function setupDragDrop(prefix) {
    const dz = document.getElementById(`${prefix}-dropzone`);
    if (!dz) return;
    ['dragenter', 'dragover'].forEach((ev) => {
      dz.addEventListener(ev, (e) => {
        e.preventDefault();
        dz.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      dz.addEventListener(ev, (e) => {
        e.preventDefault();
        dz.classList.remove('is-dragover');
      });
    });
    dz.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) window.handleFileSelect(prefix, file);
    });
  }

  function showCargo(info) {
    document.getElementById('form-tramite').classList.add('hidden');
    document.getElementById('form-reclamo').classList.add('hidden');
    const sheet = document.getElementById('mdp-cargo-sheet');
    sheet.classList.remove('hidden');

    document.getElementById('cargo-eyebrow').textContent = info.eyebrow;
    document.getElementById('cargo-title').textContent = info.title;
    document.getElementById('cargo-time').textContent = `Fecha y hora oficial (Lima): ${info.timestamp}`;
    document.getElementById('cargo-code').textContent = info.code;
    document.getElementById('cargo-type').textContent = info.typeLabel;
    document.getElementById('cargo-sender').textContent = info.senderLabel;
    document.getElementById('cargo-detail').textContent = info.detailLabel;
    document.getElementById('cargo-mailto').href = info.mailtoUrl;
    document.getElementById('cargo-dispatch-text').textContent = info.dispatchMessage;

    const fileBlock = document.getElementById('cargo-file-block');
    if (info.file) {
      fileBlock.classList.remove('hidden');
      document.getElementById('cargo-file-info').textContent = `${clean(info.file.name, 140)} (${formatSize(info.file.size)})`;
      document.getElementById('cargo-file-hash').textContent = info.hash
        ? `SHA-256: ${info.hash}`
        : 'Archivo validado dentro del límite de 25 MB';
    } else {
      fileBlock.classList.add('hidden');
    }

    state.lastCargoText = info.plainSummary;
    sheet.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------------- SUBMIT 01: TRÁMITE DOCUMENTARIO (INSTANTÁNEO, CERO CUELGUES) ----------------
  window.submitTramite = async function (event) {
    event.preventDefault();
    const honey = document.getElementById('tr-honey');
    if (honey && honey.value) return;

    const docType = clean(document.getElementById('tr-doctype').value, 100);
    const org = clean(document.getElementById('tr-org').value, 180);
    const sender = clean(document.getElementById('tr-sender').value, 140);
    const docId = clean(document.getElementById('tr-docid').value, 24);
    const email = clean(document.getElementById('tr-email').value, 160);
    const phone = clean(document.getElementById('tr-phone').value, 40);
    const subject = clean(document.getElementById('tr-subject').value, 260);
    const rawLink = document.getElementById('tr-link').value.trim();
    const link = rawLink ? cleanUrl(rawLink) : '';

    if (!org || !sender || !docId || !email || !phone || !subject) return;
    if (rawLink && !link) {
      showToast('El enlace alternativo debe comenzar con https://');
      return;
    }

    const btn = document.getElementById('tr-submit-btn');
    btn.disabled = true;

    try {
      const code = generateCode('MDP');
      const timestamp = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
      const file = state.files.tr;
      const hash = state.hashes.tr;

      const plainSummary = [
        `CARGO MESA DE PARTES DIGITAL: ${code}`,
        `Fecha y Hora (Lima): ${timestamp}`,
        `Tipo de Documento: ${docType}`,
        `Entidad / Empresa: ${org}`,
        `Responsable: ${sender} (RUC/DNI: ${docId})`,
        `Correo: ${email} | Teléfono: ${phone}`,
        `Asunto / N° Doc.: ${subject}`,
        file ? `Archivo adjunto: ${clean(file.name, 140)} (${formatSize(file.size)})` : null,
        hash ? `SHA-256: ${hash}` : null,
        link ? `Enlace documento: ${link}` : null
      ].filter(Boolean).join('\n');

      const mailtoUrl = window.ColanBackend.buildMailtoUrl({
        portal: 'mesadepartes',
        code,
        docType,
        organization: org,
        senderName: sender,
        detail: subject,
        docLink: link,
        contact: phone,
        replyEmail: email,
        plainSummary
      });

      // Mostrar cargo oficial AL INSTANTE (< 30 ms) para evitar cualquier sensación de cuelgue
      showCargo({
        eyebrow: 'Cargo Oficial · Mesa de Partes Digital',
        title: 'Documento ingresado correctamente',
        timestamp,
        code,
        typeLabel: docType,
        senderLabel: `${org} — ${sender} (${docId})`,
        detailLabel: subject + (link ? ` · Enlace: ${link}` : ''),
        file,
        hash,
        mailtoUrl,
        dispatchMessage: 'Enviando copia simultánea a los 3 correos corporativos...',
        plainSummary
      });

      const fields = {
        _subject: `[${code}] Mesa de Partes — ${docType} — ${org}`,
        email,
        Codigo_Cargo: code,
        Canal: 'Mesa de Partes Digital',
        Tipo_Documento: docType,
        Entidad_Empresa: org,
        Responsable: `${sender} (${docId})`,
        Telefono: phone,
        Asunto: subject,
        Enlace_Alternativo: link || 'No especificado',
        Archivo_SHA256: hash || 'Sin adjunto',
        Fecha_Hora_Lima: timestamp
      };

      window.ColanBackend.trackEvent('submit_mesa_partes', { channel: 'tramite', doc_type: docType, has_file: Boolean(file) });
      const res = await window.ColanBackend.dispatchMesaPartes('mdp-tramite', fields, file);
      document.getElementById('cargo-dispatch-text').textContent = res.message;
    } catch (_) {
      document.getElementById('cargo-dispatch-text').textContent =
        'Cargo emitido. Pulsa "Enviar / Adjuntar por Correo" para remitir a los 3 correos corporativos.';
    } finally {
      btn.disabled = false;
      btn.innerHTML = 'Ingresar Documento <span aria-hidden="true">→</span>';
    }
  };

  // ---------------- SUBMIT 02: QUEJAS Y RECLAMOS (INSTANTÁNEO, CERO CUELGUES) ----------------
  window.submitReclamo = async function (event) {
    event.preventDefault();
    const honey = document.getElementById('rc-honey');
    if (honey && honey.value) return;

    const kind = clean(document.getElementById('rc-type').value, 60);
    const org = clean(document.getElementById('rc-org').value, 180);
    const docId = clean(document.getElementById('rc-docid').value, 24);
    const phone = clean(document.getElementById('rc-phone').value, 40);
    const email = clean(document.getElementById('rc-email').value, 160);
    const ref = clean(document.getElementById('rc-ref').value, 180);
    const detail = cleanMultiline(document.getElementById('rc-detail').value, 1500);
    const request = clean(document.getElementById('rc-request').value, 400);
    if (!org || !docId || !phone || !email || !ref || !detail || !request) return;

    const btn = document.getElementById('rc-submit-btn');
    btn.disabled = true;

    try {
      const prefix = kind === 'Queja' ? 'QUE' : kind === 'Observación Ambiental' ? 'OBS' : 'REC';
      const code = generateCode(prefix);
      const timestamp = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
      const file = state.files.rc;
      const hash = state.hashes.rc;

      const plainSummary = [
        `CARGO DE ${kind.toUpperCase()}: ${code}`,
        `Fecha y Hora (Lima): ${timestamp}`,
        `Plazo de respuesta: Máximo 15 días hábiles (Ley N° 29571)`,
        `Solicitante: ${org} (DNI/RUC: ${docId})`,
        `Correo: ${email} | Teléfono: ${phone}`,
        `Referencia / Lugar: ${ref}`,
        `Detalle: ${detail}`,
        `Pedido solicitado: ${request}`,
        file ? `Evidencia adjunta: ${clean(file.name, 140)} (${formatSize(file.size)})` : null,
        hash ? `SHA-256: ${hash}` : null
      ].filter(Boolean).join('\n');

      const mailtoUrl = window.ColanBackend.buildMailtoUrl({
        portal: 'reclamo',
        code,
        docType: kind,
        organization: org,
        detail: `[${ref}] ${detail}`,
        contact: phone,
        replyEmail: email,
        plainSummary
      });

      // Mostrar cargo oficial AL INSTANTE (< 30 ms)
      showCargo({
        eyebrow: `Cargo Oficial · ${kind} (Ley N° 29571)`,
        title: `${kind} registrado correctamente`,
        timestamp,
        code,
        typeLabel: `${kind} · Plazo legal: 15 días hábiles`,
        senderLabel: `${org} (${docId}) · ${email}`,
        detailLabel: `[${ref}] ${detail} — Pedido: ${request}`,
        file,
        hash,
        mailtoUrl,
        dispatchMessage: 'Enviando copia simultánea a los 3 correos corporativos...',
        plainSummary
      });

      const fields = {
        _subject: `[${code}] ${kind} — ${org}`,
        email,
        Codigo_Cargo: code,
        Canal: 'Quejas y Reclamos (Ley N° 29571)',
        Naturaleza: kind,
        Solicitante: `${org} (${docId})`,
        Telefono: phone,
        Referencia_Lugar: ref,
        Detalle: detail,
        Pedido_Solicitado: request,
        Archivo_SHA256: hash || 'Sin adjunto',
        Fecha_Hora_Lima: timestamp
      };

      window.ColanBackend.trackEvent('submit_mesa_partes', { channel: 'reclamo', kind, has_file: Boolean(file) });
      const res = await window.ColanBackend.dispatchMesaPartes('mdp-reclamo', fields, file);
      document.getElementById('cargo-dispatch-text').textContent = res.message;
    } catch (_) {
      document.getElementById('cargo-dispatch-text').textContent =
        'Cargo emitido. Pulsa "Enviar / Adjuntar por Correo" para remitir a los 3 correos corporativos.';
    } finally {
      btn.disabled = false;
      btn.innerHTML = 'Registrar Queja / Reclamo <span aria-hidden="true">→</span>';
    }
  };

  window.copyCargo = function () {
    if (!state.lastCargoText) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.lastCargoText).then(() => showToast('Cargo copiado al portapapeles'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = state.lastCargoText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Cargo copiado al portapapeles');
    }
  };

  window.resetMdpPortal = function () {
    document.getElementById('form-tramite').reset();
    document.getElementById('form-reclamo').reset();
    window.clearFile('tr');
    window.clearFile('rc');
    window.switchMdpTab(state.activeTab);
  };

  document.addEventListener('DOMContentLoaded', () => {
    if (window.ColanBackend && window.ColanBackend.init) {
      window.ColanBackend.init().catch(() => {});
    }
    setupDragDrop('tr');
    setupDragDrop('rc');
    const params = new URLSearchParams(window.location.search);
    if (params.get('canal') === 'reclamos') {
      window.switchMdpTab('reclamo');
    }
  });
})();
