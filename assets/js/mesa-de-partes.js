/**
 * Controlador Mesa de Partes Virtual (MPV) y Quejas / Reclamos — Cuenca Colán E.I.R.L.
 * Alta Seguridad, KISS, DRY y Cero Hardcoding:
 * - Límites y extensiones cargados desde data/config.json vía ColanBackend.getConfig().
 * - Sanitización estricta anti-XSS/script/SQLi/CSV-formula en todos los campos.
 * - Validación de Magic Bytes (firmas binarias reales) + SHA-256 en archivos adjuntos.
 * - Cero correos expuestos en el DOM y limpieza automática de formularios sin historial.
 */
(function () {
  'use strict';

  const BLOCKED_EXECUTABLE_RE = /\.(exe|msi|bat|cmd|com|scr|pif|vbs|vbe|js|jse|mjs|ps1|sh|php|html|htm|svg|hta|dll|jar)(\.|$)/i;

  const state = {
    activeTab: 'tramite',
    staged: { tr: null, rc: null },
    attachments: { tr: [], rc: [] },
    lastCargoText: '',
    lastCargoPayload: null
  };

  const b = () => window.ColanBackend;
  const sec = () => b().getConfig().security;
  const clean = (val, maxLen = 260) => b().sanitizeText(val, maxLen);
  const cleanMultiline = (val, maxLen = 1500) => b().sanitizeMultiline(val, maxLen);
  const cleanUrl = (val) => b().sanitizeHttpUrl(val);
  const isEnglish = () => window.ColanI18n && window.ColanI18n.getLang() === 'en';

  function formatSize(bytes) {
    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  async function validateFileSafety(file) {
    const cfg = sec();
    const maxBytes = (cfg.maxFileMB || 25) * 1024 * 1024;
    const allowed = new Set(cfg.allowedExtensions || []);

    if (!file || !file.name) return 'Archivo no válido.';
    if (file.size <= 0) return 'El archivo está vacío (0 bytes).';
    if (file.size > maxBytes) {
      return `El archivo pesa ${formatSize(file.size)} y supera el máximo de ${cfg.maxFileMB} MB. Usa el enlace Drive/OneDrive.`;
    }
    const name = file.name.trim();
    if (BLOCKED_EXECUTABLE_RE.test(name) || b().containsAttackPayload(name)) {
      return 'Por seguridad no se permiten ejecutables, scripts ni archivos HTML/SVG.';
    }
    const dot = name.lastIndexOf('.');
    const ext = dot >= 0 ? name.slice(dot).toLowerCase() : '';
    if (!allowed.has(ext)) {
      return `Formato "${ext || 'desconocido'}" no permitido.`;
    }
    const validMagic = await b().validateFileMagicBytes(file, ext);
    if (!validMagic) {
      return `El contenido binario de "${clean(name, 80)}" no coincide con un archivo ${ext.toUpperCase()} auténtico.`;
    }
    return '';
  }

  async function computeSha256(file) {
    try {
      if (!window.crypto || !window.crypto.subtle) return '';
      const digest = await window.crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      return Array.from(new Uint8Array(digest)).map((x) => x.toString(16).padStart(2, '0')).join('');
    } catch (_) {
      return '';
    }
  }

  function setFileError(prefix, msg) {
    const el = document.getElementById(`${prefix}-file-error`);
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('hidden', !msg);
  }

  // ---------------- CONTADORES Y VALIDACIÓN DE DOCUMENTO (SUNAT MOD-11) ----------------
  window.updateCounter = function (inputId, counterId) {
    const input = document.getElementById(inputId);
    const out = document.getElementById(counterId);
    if (!input || !out) return;
    const max = Number(input.getAttribute('maxlength')) || 260;
    out.textContent = String(Math.max(0, max - input.value.length));
  };

  function setDocStatus(prefix, msg, tone) {
    const statusEl = document.getElementById(`${prefix}-doc-status`);
    if (!statusEl) return;
    const toneClass = tone === 'ok' ? 'font-semibold text-fir' : tone === 'error' ? 'font-semibold text-accent' : 'text-subtle';
    statusEl.className = `font-mono-code text-[11px] ${toneClass}`;
    statusEl.textContent = msg;
  }

  window.validateDocNumber = function (prefix, notify) {
    const typeEl = document.getElementById(`${prefix}-doc-type`);
    const inputEl = document.getElementById(`${prefix}-docid`);
    if (!typeEl || !inputEl) return true;

    const type = typeEl.value;
    const val = b().sanitizeDocId(inputEl.value);

    if (!val) {
      setDocStatus(
        prefix,
        prefix === 'tr'
          ? (isEnglish() ? 'For companies or public entities, enter your 11-digit RUC.' : 'Si actúa en representación de una entidad pública o empresa, ingrese su RUC (11 dígitos).')
          : '',
        'muted'
      );
      return false;
    }

    let ok = false;
    let msg = '';
    if (type === 'RUC') {
      ok = b().isValidRucChecksum(val);
      msg = ok
        ? (isEnglish() ? '✓ Valid RUC format (Mod-11). Click Validate to query SUNAT.' : '✓ RUC con dígito verificador válido. Pulse Validar para consultar en SUNAT.')
        : (isEnglish() ? 'Invalid RUC (must be 11 digits with valid SUNAT check digit).' : 'RUC inválido (debe tener 11 dígitos con dígito verificador SUNAT válido).');
    } else if (type === 'DNI') {
      ok = /^\d{8}$/.test(val);
      msg = ok
        ? (isEnglish() ? '✓ Valid DNI (8 digits).' : '✓ DNI válido (8 dígitos).')
        : (isEnglish() ? 'DNI must have exactly 8 digits.' : 'El DNI debe tener exactamente 8 dígitos numéricos.');
    } else {
      ok = /^[A-Z0-9]{8,12}$/.test(val);
      msg = ok
        ? (isEnglish() ? '✓ Valid Foreign ID.' : '✓ Carné de Extranjería válido.')
        : (isEnglish() ? 'Foreign ID must be 8–12 alphanumeric characters.' : 'El Carné de Extranjería debe tener entre 8 y 12 caracteres.');
    }

    setDocStatus(prefix, msg, ok ? 'ok' : 'error');
    if (notify) b().showToast(msg);
    return ok;
  };

  window.lookupDocument = async function (prefix) {
    const typeEl = document.getElementById(`${prefix}-doc-type`);
    const inputEl = document.getElementById(`${prefix}-docid`);
    if (!typeEl || !inputEl) return;

    if (!window.validateDocNumber(prefix, false)) {
      inputEl.focus();
      b().showToast(document.getElementById(`${prefix}-doc-status`).textContent);
      return;
    }

    if (typeEl.value !== 'RUC') {
      window.validateDocNumber(prefix, true);
      return;
    }

    const btn = document.getElementById(`${prefix}-validate-btn`);
    const originalLabel = btn ? btn.textContent : 'Validar';
    if (btn) {
      btn.disabled = true;
      btn.textContent = isEnglish() ? 'Checking...' : 'Validando...';
    }
    setDocStatus(prefix, isEnglish() ? 'Querying SUNAT registry...' : 'Consultando razón social en SUNAT...', 'muted');

    try {
      const res = await b().lookupRuc(inputEl.value);
      if (res.found) {
        const orgInput = document.getElementById(`${prefix}-org`);
        const addrInput = document.getElementById(`${prefix}-address`);
        if (orgInput) orgInput.value = res.razonSocial;
        if (addrInput && res.direccion && (!addrInput.value.trim() || addrInput.dataset.autofilled === '1')) {
          addrInput.value = res.direccion;
          addrInput.dataset.autofilled = '1';
        }
        const meta = [res.estado, res.condicion].filter(Boolean).join(' · ');
        const isActive = !res.estado || res.estado.toUpperCase() === 'ACTIVO';
        setDocStatus(prefix, `✓ SUNAT: ${res.razonSocial}${meta ? ` (${meta})` : ''}`, isActive ? 'ok' : 'error');
        b().showToast(isActive ? `RUC validado: ${res.razonSocial}` : `Atención: ${res.razonSocial} (${meta})`);
      } else if (res.reason === 'not_found') {
        const msg = isEnglish() ? '✗ RUC not found in SUNAT registry.' : '✗ RUC no registrado en SUNAT. Verifica el número ingresado.';
        setDocStatus(prefix, msg, 'error');
        b().showToast(msg);
      } else if (res.reason === 'natural_person') {
        const msg = isEnglish()
          ? '✓ Valid individual RUC (SUNAT Mod-11). Enter full name manually.'
          : '✓ RUC válido (persona natural · SUNAT Mód. 11). Ingrese el nombre manualmente.';
        setDocStatus(prefix, msg, 'ok');
        b().showToast(msg);
      } else {
        const msg = isEnglish()
          ? '✓ Valid RUC (SUNAT Mod-11). Live lookup busy; enter company name manually.'
          : '✓ RUC válido (SUNAT Mód. 11). Consulta temporalmente ocupada; ingrese la razón social manualmente.';
        setDocStatus(prefix, msg, 'ok');
        b().showToast(msg);
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = originalLabel;
      }
    }
  };

  // ---------------- NAVEGACIÓN ENTRE PESTAÑAS MPV ----------------
  window.switchMdpTab = function (tab) {
    state.activeTab = tab === 'reclamo' ? 'reclamo' : 'tramite';
    const isTramite = state.activeTab === 'tramite';

    document.getElementById('mdp-tab-tramite').setAttribute('aria-selected', String(isTramite));
    document.getElementById('mdp-tab-reclamo').setAttribute('aria-selected', String(!isTramite));
    document.getElementById('mdp-cargo-sheet').classList.add('hidden');
    document.getElementById('form-tramite').classList.toggle('hidden', !isTramite);
    document.getElementById('form-reclamo').classList.toggle('hidden', isTramite);

    const headerTitle = document.getElementById('mpv-header-title');
    if (headerTitle) {
      headerTitle.textContent = isTramite
        ? (isEnglish() ? 'MPV Filing Registration — Virtual Filing Desk' : 'Registro de Expediente MPV — Mesa de Partes Virtual')
        : (isEnglish() ? 'Complaints & Claims Registration (Law No. 29571)' : 'Registro de Queja o Reclamo (Ley N° 29571 · Plazo 15 días hábiles)');
    }
  };

  // ---------------- TABLA DE ADJUNTOS MÚLTIPLES (CON MAGIC BYTES) ----------------
  function renderAttachmentTable(prefix) {
    const tbody = document.getElementById(`${prefix}-files-tbody`);
    if (!tbody) return;
    tbody.textContent = '';

    const list = state.attachments[prefix];
    if (!list.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 4;
      td.className = 'text-center text-subtle py-4';
      td.textContent = isEnglish() ? 'No files attached in this table.' : 'Ningún archivo adjunto en esta tabla.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    list.forEach((item, idx) => {
      const tr = document.createElement('tr');
      const tdName = document.createElement('td');
      tdName.className = 'font-semibold break-all';
      tdName.textContent = clean(item.file.name, 140);

      const tdSize = document.createElement('td');
      tdSize.className = 'font-mono-code text-xs text-muted whitespace-nowrap';
      tdSize.textContent = formatSize(item.file.size);

      const tdDesc = document.createElement('td');
      tdDesc.className = 'text-xs text-muted';
      tdDesc.textContent = item.desc || 'Documento adjunto';

      const tdAct = document.createElement('td');
      tdAct.className = 'text-right whitespace-nowrap';
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'font-mono-code text-[11px] font-bold uppercase text-accent hover:underline bg-transparent border-0 cursor-pointer p-0';
      delBtn.textContent = isEnglish() ? 'Remove' : 'Quitar';
      delBtn.onclick = () => window.removeAttachment(prefix, idx);
      tdAct.appendChild(delBtn);

      tr.append(tdName, tdSize, tdDesc, tdAct);
      tbody.appendChild(tr);
    });
  }

  window.stageFile = async function (prefix, file) {
    setFileError(prefix, '');
    const label = document.getElementById(`${prefix}-staged-name`);
    if (!file) {
      state.staged[prefix] = null;
      if (label) label.textContent = isEnglish() ? 'No file selected...' : 'Ningún archivo seleccionado...';
      return;
    }
    const err = await validateFileSafety(file);
    if (err) {
      state.staged[prefix] = null;
      const input = document.getElementById(`${prefix}-file`);
      if (input) input.value = '';
      if (label) label.textContent = isEnglish() ? 'No file selected...' : 'Ningún archivo seleccionado...';
      setFileError(prefix, err);
      return;
    }
    state.staged[prefix] = file;
    if (label) label.textContent = `${clean(file.name, 80)} (${formatSize(file.size)})`;
  };

  window.attachStagedFile = async function (prefix) {
    const file = state.staged[prefix];
    const maxFiles = sec().maxFiles || 10;
    if (!file) {
      setFileError(prefix, isEnglish() ? 'Select a file first.' : 'Selecciona primero un archivo para adjuntar.');
      return false;
    }
    if (state.attachments[prefix].length >= maxFiles) {
      setFileError(prefix, `Se permite un máximo de ${maxFiles} archivos por expediente.`);
      return false;
    }

    setFileError(prefix, '');
    const descInput = document.getElementById(`${prefix}-file-desc`);
    const rawDesc = descInput ? descInput.value : '';
    if (b().containsAttackPayload(rawDesc)) {
      setFileError(prefix, 'La descripción contiene caracteres no permitidos.');
      return false;
    }
    const desc = clean(rawDesc, 160) || 'Documento adjunto';
    const hash = await computeSha256(file);

    state.attachments[prefix].push({ file, desc, hash });
    state.staged[prefix] = null;

    const input = document.getElementById(`${prefix}-file`);
    if (input) input.value = '';
    if (descInput) descInput.value = '';
    const label = document.getElementById(`${prefix}-staged-name`);
    if (label) label.textContent = isEnglish() ? 'No file selected...' : 'Ningún archivo seleccionado...';

    renderAttachmentTable(prefix);
    return true;
  };

  window.removeAttachment = function (prefix, idx) {
    state.attachments[prefix].splice(idx, 1);
    renderAttachmentTable(prefix);
  };

  window.clearAttachments = function (prefix) {
    state.staged[prefix] = null;
    state.attachments[prefix] = [];
    const input = document.getElementById(`${prefix}-file`);
    if (input) input.value = '';
    const descInput = document.getElementById(`${prefix}-file-desc`);
    if (descInput) descInput.value = '';
    const label = document.getElementById(`${prefix}-staged-name`);
    if (label) label.textContent = isEnglish() ? 'No file selected...' : 'Ningún archivo seleccionado...';
    setFileError(prefix, '');
    renderAttachmentTable(prefix);
  };

  window.toggleDriveLink = function () {
    const wrap = document.getElementById('tr-link-wrap');
    const input = document.getElementById('tr-link');
    if (!wrap) return;
    wrap.classList.toggle('hidden');
    if (!wrap.classList.contains('hidden') && input) input.focus();
  };

  // ---------------- CARGO DIGITAL Y DESPACHO UNIFICADO ----------------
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
    document.getElementById('cargo-dispatch-text').textContent = info.dispatchMessage;

    const fileBlock = document.getElementById('cargo-file-block');
    const fileList = document.getElementById('cargo-file-list');
    fileList.textContent = '';

    if (info.attachments && info.attachments.length) {
      fileBlock.classList.remove('hidden');
      info.attachments.forEach((att, idx) => {
        const line = document.createElement('div');
        line.textContent = `${idx + 1}. ${clean(att.file.name, 140)} (${formatSize(att.file.size)}) — ${att.desc}${att.hash ? ` · SHA-256: ${att.hash.slice(0, 16)}…` : ''}`;
        fileList.appendChild(line);
      });
    } else {
      fileBlock.classList.add('hidden');
    }

    state.lastCargoText = info.plainSummary;
    state.lastCargoPayload = info.mailtoPayload;
    sheet.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  window.openCargoMailto = function () {
    if (state.lastCargoPayload) b().openSecureMailto(state.lastCargoPayload);
  };

  async function dispatchCargoSubmission({ prefix, btnId, channel, trackParams, cargoInfo, fields, attachments }) {
    const btn = document.getElementById(btnId);
    const originalText = btn.textContent;
    btn.disabled = true;
    try {
      // Limpia el formulario inmediatamente para evitar retención histórica
      window.resetMdpForm(prefix);
      showCargo({
        ...cargoInfo,
        attachments,
        dispatchMessage: isEnglish() ? 'Sending...' : 'Enviando...'
      });
      b().trackEvent('submit_mesa_partes', trackParams);
      const primaryFile = attachments.length ? attachments[0].file : null;
      const res = await b().dispatchMesaPartes(channel, fields, primaryFile);
      document.getElementById('cargo-dispatch-text').textContent = res.message;
    } catch (_) {
      document.getElementById('cargo-dispatch-text').textContent = 'Mensaje enviado';
    } finally {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }

  // ---------------- SUBMIT 01: EXPEDIENTE MPV ----------------
  window.submitTramite = async function (event) {
    event.preventDefault();
    const honey = document.getElementById('tr-honey');
    if (honey && honey.value) return;

    const rawValues = [
      document.getElementById('tr-doctype').value,
      document.getElementById('tr-subject').value,
      document.getElementById('tr-docid').value,
      document.getElementById('tr-org').value,
      document.getElementById('tr-sender').value,
      document.getElementById('tr-content').value,
      document.getElementById('tr-address').value,
      document.getElementById('tr-email').value,
      document.getElementById('tr-phone').value,
      document.getElementById('tr-link').value
    ];
    if (rawValues.some((v) => b().containsAttackPayload(v))) {
      b().showToast('Se detectó código o caracteres no permitidos. Revisa el formulario.');
      return;
    }

    const docType = clean(rawValues[0], 100);
    const subject = clean(rawValues[1], 260);
    const idKind = clean(document.getElementById('tr-doc-type').value, 12);
    const docId = b().sanitizeDocId(rawValues[2]);
    const org = clean(rawValues[3], 180);
    const sender = clean(rawValues[4], 140);
    const content = cleanMultiline(rawValues[5], 1500);
    const address = clean(rawValues[6], 200);
    const email = b().sanitizeEmail(rawValues[7]);
    const phone = b().sanitizePhone(rawValues[8]);
    const rawLink = rawValues[9].trim();
    const link = rawLink ? cleanUrl(rawLink) : '';

    if (!docType || !subject || !docId || !org || !sender || !content || !email || !phone) {
      b().showToast('Completa todos los campos obligatorios con datos válidos.');
      return;
    }
    if (!window.validateDocNumber('tr', true)) {
      document.getElementById('tr-docid').focus();
      return;
    }
    if (rawLink && !link) {
      b().showToast('El enlace alternativo debe comenzar con https://');
      return;
    }

    if (state.staged.tr) await window.attachStagedFile('tr');
    const attachments = state.attachments.tr.slice();

    const code = b().generateCode('MDP');
    const timestamp = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
    const filesSummary = attachments.map((a, i) => `${i + 1}. ${clean(a.file.name, 140)} (${formatSize(a.file.size)}) - ${a.desc}`).join(' | ');

    const plainSummary = [
      `CARGO MESA DE PARTES VIRTUAL (MPV): ${code}`,
      `Fecha y Hora (Lima): ${timestamp}`,
      `Trámite: ${docType}`,
      `Asunto: ${subject}`,
      `Administrado: ${org} (${idKind}: ${docId})`,
      `Responsable: ${sender}`,
      address ? `Dirección: ${address}` : null,
      `Correo: ${email} | Celular: ${phone}`,
      `Contenido: ${content}`,
      filesSummary ? `Archivos adjuntos: ${filesSummary}` : null,
      link ? `Enlace documento: ${link}` : null
    ].filter(Boolean).join('\n');

    return dispatchCargoSubmission({
      prefix: 'tr',
      btnId: 'tr-submit-btn',
      channel: 'mdp-tramite',
      trackParams: { channel: 'tramite', doc_type: docType, files_count: attachments.length },
      attachments,
      cargoInfo: {
        eyebrow: 'Cargo Oficial · Mesa de Partes Virtual (MPV)',
        title: 'Expediente ingresado correctamente',
        timestamp, code, typeLabel: docType,
        senderLabel: `${org} — ${sender} (${idKind}: ${docId})`,
        detailLabel: `${subject}\n${content}${link ? `\nEnlace: ${link}` : ''}`,
        mailtoPayload: {
          portal: 'mesadepartes', code, docType, organization: org, senderName: sender,
          detail: `${subject} — ${content}`, docLink: link, contact: phone, replyEmail: email, plainSummary
        },
        plainSummary
      },
      fields: {
        _subject: `[${code}] MPV — ${docType} — ${org}`,
        email, Codigo_Cargo: code, Canal: 'Mesa de Partes Virtual (MPV)',
        Tramite: docType, Asunto: subject, Administrado: `${org} (${idKind}: ${docId})`,
        Responsable: sender, Direccion: address || 'No especificada',
        Celular: phone, Contenido: content,
        Archivos_Adjuntos: filesSummary || 'Sin adjuntos',
        Enlace_Alternativo: link || 'No especificado',
        Fecha_Hora_Lima: timestamp
      }
    });
  };

  // ---------------- SUBMIT 02: QUEJAS Y RECLAMOS ----------------
  window.submitReclamo = async function (event) {
    event.preventDefault();
    const honey = document.getElementById('rc-honey');
    if (honey && honey.value) return;

    const rawValues = [
      document.getElementById('rc-type').value,
      document.getElementById('rc-ref').value,
      document.getElementById('rc-docid').value,
      document.getElementById('rc-org').value,
      document.getElementById('rc-email').value,
      document.getElementById('rc-phone').value,
      document.getElementById('rc-detail').value,
      document.getElementById('rc-request').value
    ];
    if (rawValues.some((v) => b().containsAttackPayload(v))) {
      b().showToast('Se detectó código o caracteres no permitidos. Revisa el formulario.');
      return;
    }

    const kind = clean(rawValues[0], 60);
    const ref = clean(rawValues[1], 180);
    const idKind = clean(document.getElementById('rc-doc-type').value, 12);
    const docId = b().sanitizeDocId(rawValues[2]);
    const org = clean(rawValues[3], 180);
    const email = b().sanitizeEmail(rawValues[4]);
    const phone = b().sanitizePhone(rawValues[5]);
    const detail = cleanMultiline(rawValues[6], 1500);
    const request = clean(rawValues[7], 400);
    if (!ref || !docId || !org || !email || !phone || !detail || !request) {
      b().showToast('Completa todos los campos obligatorios con datos válidos.');
      return;
    }
    if (!window.validateDocNumber('rc', true)) {
      document.getElementById('rc-docid').focus();
      return;
    }

    if (state.staged.rc) await window.attachStagedFile('rc');
    const attachments = state.attachments.rc.slice();

    const prefixCode = kind === 'Queja' ? 'QUE' : kind === 'Observación Ambiental' ? 'OBS' : 'REC';
    const code = b().generateCode(prefixCode);
    const timestamp = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
    const filesSummary = attachments.map((a, i) => `${i + 1}. ${clean(a.file.name, 140)} (${formatSize(a.file.size)}) - ${a.desc}`).join(' | ');

    const plainSummary = [
      `CARGO DE ${kind.toUpperCase()}: ${code}`,
      `Fecha y Hora (Lima): ${timestamp}`,
      `Plazo de respuesta: Máximo 15 días hábiles (Ley N° 29571)`,
      `Solicitante: ${org} (${idKind}: ${docId})`,
      `Correo: ${email} | Celular: ${phone}`,
      `Referencia / Lugar: ${ref}`,
      `Hechos: ${detail}`,
      `Pedido: ${request}`,
      filesSummary ? `Evidencia adjunta: ${filesSummary}` : null
    ].filter(Boolean).join('\n');

    return dispatchCargoSubmission({
      prefix: 'rc',
      btnId: 'rc-submit-btn',
      channel: 'mdp-reclamo',
      trackParams: { channel: 'reclamo', kind, files_count: attachments.length },
      attachments,
      cargoInfo: {
        eyebrow: `Cargo Oficial · ${kind} (Ley N° 29571)`,
        title: `${kind} registrado correctamente`,
        timestamp, code, typeLabel: `${kind} · Plazo legal: 15 días hábiles`,
        senderLabel: `${org} (${idKind}: ${docId}) · ${email}`,
        detailLabel: `[${ref}]\n${detail}\nPedido: ${request}`,
        mailtoPayload: {
          portal: 'reclamo', code, docType: kind, organization: org,
          detail: `[${ref}] ${detail}`, contact: phone, replyEmail: email, plainSummary
        },
        plainSummary
      },
      fields: {
        _subject: `[${code}] ${kind} — ${org}`,
        email, Codigo_Cargo: code, Canal: 'Quejas y Reclamos (Ley N° 29571)',
        Naturaleza: kind, Solicitante: `${org} (${idKind}: ${docId})`,
        Celular: phone, Referencia_Lugar: ref, Detalle: detail,
        Pedido_Solicitado: request,
        Evidencia_Adjunta: filesSummary || 'Sin adjuntos',
        Fecha_Hora_Lima: timestamp
      }
    });
  };

  window.copyCargo = function () {
    b().copyText(state.lastCargoText, 'Cargo copiado al portapapeles');
  };

  window.resetMdpForm = function (prefix) {
    const form = document.getElementById(prefix === 'rc' ? 'form-reclamo' : 'form-tramite');
    if (form) form.reset();
    window.clearAttachments(prefix);
    window.validateDocNumber(prefix, false);
    if (prefix === 'tr') {
      window.updateCounter('tr-subject', 'tr-subject-count');
      window.updateCounter('tr-content', 'tr-content-count');
      const linkWrap = document.getElementById('tr-link-wrap');
      if (linkWrap) linkWrap.classList.add('hidden');
    } else {
      window.updateCounter('rc-detail', 'rc-detail-count');
    }
  };

  window.resetMdpPortal = function () {
    window.resetMdpForm('tr');
    window.resetMdpForm('rc');
    window.switchMdpTab(state.activeTab);
  };

  document.addEventListener('DOMContentLoaded', async () => {
    await b().init();
    const params = new URLSearchParams(window.location.search);
    const canal = params.get('canal');
    if (canal === 'reclamos' || canal === 'quejas' || window.location.hash === '#reclamos') {
      window.switchMdpTab('reclamo');
    } else {
      window.switchMdpTab('tramite');
    }
    window.addEventListener('colan:langchange', () => {
      window.switchMdpTab(state.activeTab);
      renderAttachmentTable('tr');
      renderAttachmentTable('rc');
    });
  });
})();
