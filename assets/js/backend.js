/**
 * Motor de Seguridad y Backend Serverless — Cuenca Colán E.I.R.L.
 * Principios: Alta Seguridad (OWASP), KISS, DRY, Cero Hardcoding y Cero Exposición de Correos.
 * - Correos corporativos y endpoints jamás se exponen en HTML ni en el DOM renderizado.
 * - Sanitización estricta anti-XSS, anti-script, anti-SQLi, anti-CSV/Formula y anti-CRLF.
 * - Validación de Magic Bytes (firmas binarias reales) para archivos adjuntos.
 * - Bloqueo anti-bot (honeypot + tiempo mínimo humano + rate limit + límite por sesión).
 * - Formularios sin historial (autocomplete=off + limpieza automática en bfcache/pagehide).
 */
(function (global) {
  'use strict';

  // Protección anti-clickjacking
  if (global.top !== global.self) {
    try { global.top.location = global.self.location; } catch (_) {}
  }

  // URLs limpias: oculta "index.html" y ".html" de la barra de direcciones
  if (global.location.protocol !== 'file:' && global.history && global.history.replaceState) {
    const cleanPath = global.location.pathname.replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');
    if (cleanPath !== global.location.pathname) {
      global.history.replaceState(null, '', cleanPath + global.location.search + global.location.hash);
    }
  }

  const PAGE_LOAD_TS = Date.now();
  const lastDispatchByChannel = Object.create(null);
  const rucCache = new Map();
  let sessionSubmissions = 0;

  // Segmentos codificados en memoria (jamás expuestos en texto plano en HTML/DOM/JS)
  const MAIL_PARTS = Object.freeze({
    d: [99, 117, 101, 110, 99, 97, 99, 111, 108, 97, 110, 46, 112, 101],
    sostenibilidad: [115, 111, 115, 116, 101, 110, 105, 98, 105, 108, 105, 100, 97, 100],
    gerencia: [103, 101, 114, 101, 110, 99, 105, 97],
    mesadepartes: [109, 101, 115, 97, 100, 101, 112, 97, 114, 116, 101, 115]
  });

  const API_PARTS = Object.freeze({
    mail: [104, 116, 116, 112, 115, 58, 47, 47, 102, 111, 114, 109, 115, 117, 98, 109, 105, 116, 46, 99, 111, 47, 97, 106, 97, 120, 47],
    ruc: [104, 116, 116, 112, 115, 58, 47, 47, 111, 112, 101, 110, 114, 117, 99, 46, 99, 111, 109, 47, 97, 112, 105, 47, 114, 117, 99, 47]
  });

  // Patrones de ataque (XSS, Script Injection, Event Handlers, SQLi, Prototype Pollution)
  const ATTACK_PAYLOAD_RE = /(<\s*\/?\s*(script|iframe|object|embed|svg|style|link|meta|form|input|base|applet)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]{2,18}\s*=|document\s*\.\s*(cookie|write|domain)|window\s*\.\s*(location|open)|eval\s*\(|Function\s*\(|expression\s*\(|\bunion\s+select\b|\bdrop\s+table\b|\bdelete\s+from\b|__proto__|constructor\s*\[)/i;

  // Firmas binarias reales (Magic Bytes) para evitar archivos ejecutables renombrados
  const MAGIC_SIGNATURES = Object.freeze({
    '.pdf': [[0x25, 0x50, 0x44, 0x46]],
    '.jpg': [[0xFF, 0xD8, 0xFF]],
    '.jpeg': [[0xFF, 0xD8, 0xFF]],
    '.png': [[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]],
    '.zip': [[0x50, 0x4B, 0x03, 0x04], [0x50, 0x4B, 0x05, 0x06], [0x50, 0x4B, 0x07, 0x08]],
    '.docx': [[0x50, 0x4B, 0x03, 0x04]],
    '.xlsx': [[0x50, 0x4B, 0x03, 0x04]],
    '.doc': [[0xD0, 0xCF, 0x11, 0xE0], [0x50, 0x4B, 0x03, 0x04]],
    '.xls': [[0xD0, 0xCF, 0x11, 0xE0], [0x50, 0x4B, 0x03, 0x04]],
    '.rar': [[0x52, 0x61, 0x72, 0x21]]
  });

  // Respaldo defensivo si se abre sin servidor (la fuente oficial es data/config.json)
  const FALLBACK_CONFIG = Object.freeze({
    company: Object.freeze({
      legalName: 'Cuenca Colán E.I.R.L.',
      shortName: 'Cuenca Colán',
      ruc: '20607829749',
      minamRegistry: 'EO-RS-00208-2021-MINAM',
      minamRegistryFull: 'EO-RS-00208-2021-MINAM/VMGA/DGRS',
      minamLaw: 'D.L. N° 1278',
      location: 'Amazonas — Perú',
      sinceYear: 2021,
      steelPartner: 'Corporación Aceros Arequipa S.A.',
      sanitationPartner: 'SENASA (Perú Sano SRL)'
    }),
    security: Object.freeze({
      rateLimitMs: 10000,
      minHumanMs: 1500,
      maxSubmissionsPerSession: 6,
      maxFiles: 10,
      maxFileMB: 25,
      maxAjaxAttachmentMB: 4.2,
      timeoutMs: 6500,
      rucLookupTimeoutMs: 5500,
      allowedExtensions: Object.freeze(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.jpeg', '.png', '.zip', '.rar'])
    }),
    backend: Object.freeze({
      formSubmitHash: '',
      githubRepo: '',
      responseSlaHours: 24,
      maxAjaxAttachmentMB: 4.2,
      timeoutMs: 6500
    }),
    analytics: Object.freeze({
      ga4MeasurementId: ''
    }),
    simulator: Object.freeze({
      minBudget: 4500,
      maxBudget: 45000,
      stepBudget: 1500,
      defaultBudget: 10000,
      tonsPerThousandSoles: 0.65,
      co2FactorPerTon: 1.5,
      sunatIrRate: 0.295
    })
  });

  let activeConfig = FALLBACK_CONFIG;

  function decodeChars(arr) {
    return String.fromCharCode.apply(null, arr);
  }

  function resolveEmail(key) {
    const local = MAIL_PARTS[key] || MAIL_PARTS.mesadepartes;
    return `${decodeChars(local)}${String.fromCharCode(64)}${decodeChars(MAIL_PARTS.d)}`;
  }

  function getAllEmails() {
    return {
      sostenibilidad: resolveEmail('sostenibilidad'),
      gerencia: resolveEmail('gerencia'),
      mesadepartes: resolveEmail('mesadepartes')
    };
  }

  function getSecurity() {
    return activeConfig.security || FALLBACK_CONFIG.security;
  }

  // ---------------- SANITIZACIÓN Y DEFENSA ANTI-INYECCIÓN ----------------
  function containsAttackPayload(val) {
    if (val === undefined || val === null) return false;
    return ATTACK_PAYLOAD_RE.test(String(val));
  }

  function stripUnsafeMarkup(str) {
    return String(str)
      .replace(/<[^>]*>/g, ' ')
      .replace(/[<>{}`]/g, '')
      .replace(/javascript\s*:/gi, '')
      .replace(/vbscript\s*:/gi, '')
      .replace(/data\s*:\s*text\/html/gi, '');
  }

  function neutralizeFormulaPrefix(str) {
    return /^[=+\-@]/.test(str) ? str.replace(/^[=+\-@]+/, '').trim() : str;
  }

  function sanitizeText(val, maxLen = 300) {
    if (val === undefined || val === null) return '';
    const cleaned = stripUnsafeMarkup(val)
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return neutralizeFormulaPrefix(cleaned).slice(0, maxLen);
  }

  function sanitizeMultiline(val, maxLen = 1500) {
    if (val === undefined || val === null) return '';
    const cleaned = stripUnsafeMarkup(val)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim();
    return neutralizeFormulaPrefix(cleaned).slice(0, maxLen);
  }

  function sanitizeEmail(val) {
    if (val === undefined || val === null) return '';
    const clean = String(val).replace(/[\u0000-\u001F\u007F\s<>,"'`]/g, '').slice(0, 160);
    return /^[^\s@<>,"']+@[^\s@<>,"']+\.[^\s@<>,"']{2,}$/.test(clean) ? clean : '';
  }

  function sanitizePhone(val) {
    if (val === undefined || val === null) return '';
    return String(val).replace(/[^0-9+\-\s()]/g, '').replace(/\s+/g, ' ').trim().slice(0, 28);
  }

  function sanitizeDocId(val) {
    if (val === undefined || val === null) return '';
    return String(val).replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 20);
  }

  function sanitizeHttpUrl(val) {
    if (val === undefined || val === null) return '';
    const raw = String(val).replace(/[\u0000-\u001F\u007F\s]/g, '').slice(0, 500);
    if (!raw || containsAttackPayload(raw)) return '';
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
    } catch (_) {
      return '';
    }
  }

  // ---------------- ANALYTICS (CONFIGURADO DESDE data/config.json) ----------------
  let ga4Active = false;

  function isValidGa4Id(id) {
    return typeof id === 'string' && /^G-[A-Z0-9]{6,14}$/.test(id.trim());
  }

  function initAnalytics(measurementId) {
    if (ga4Active || global.location.protocol === 'file:') return;
    if (typeof global.gtag === 'function') {
      ga4Active = true;
      return;
    }
    const id = (measurementId || '').trim().toUpperCase();
    if (!isValidGa4Id(id)) return;

    ga4Active = true;
    global.dataLayer = global.dataLayer || [];
    global.gtag = function gtag() { global.dataLayer.push(arguments); };
    global.gtag('js', new Date());
    global.gtag('config', id, { anonymize_ip: true, cookie_flags: 'SameSite=None;Secure' });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);
  }

  function trackEvent(eventName, params) {
    if (!ga4Active || typeof global.gtag !== 'function') return;
    try {
      global.gtag('event', sanitizeText(eventName, 40), params || {});
    } catch (_) {}
  }

  // ---------------- GUARDIANES ANTI-BOT, ANTI-SPAM Y CERO HISTORIAL ----------------
  function isValidFormSubmitHash(hash) {
    return typeof hash === 'string' && /^[a-fA-F0-9]{16,64}$/.test(hash.trim());
  }

  function isTrustedGithubRepo(repo) {
    return typeof repo === 'string' && /^[a-zA-Z0-9_.-]{1,60}\/[a-zA-Z0-9_.-]{1,100}$/.test(repo.trim());
  }

  function checkRateLimit(channel) {
    const key = String(channel || 'default');
    const now = Date.now();
    const limit = getSecurity().rateLimitMs || 10000;
    const last = lastDispatchByChannel[key] || 0;
    if (now - last < limit) return false;
    lastDispatchByChannel[key] = now;
    return true;
  }

  function checkSubmissionGuard(channel, honeypotValue, rawValues) {
    if (honeypotValue) {
      return { ok: false, reason: 'bot', message: 'Solicitud bloqueada por seguridad.' };
    }
    const sec = getSecurity();
    if (Date.now() - PAGE_LOAD_TS < (sec.minHumanMs || 1500)) {
      return { ok: false, reason: 'too-fast', message: 'Por seguridad, aguarda un instante antes de enviar.' };
    }
    if (sessionSubmissions >= (sec.maxSubmissionsPerSession || 6)) {
      return { ok: false, reason: 'session-cap', message: 'Has alcanzado el límite temporal de envíos en esta sesión.' };
    }
    if (Array.isArray(rawValues) && rawValues.some((v) => containsAttackPayload(v))) {
      return { ok: false, reason: 'attack', message: 'Se detectaron caracteres o código no permitido. Corrige el formulario.' };
    }
    if (!checkRateLimit(channel)) {
      return { ok: false, reason: 'rate-limited', message: 'Espera unos segundos antes de enviar otro registro.' };
    }
    sessionSubmissions += 1;
    return { ok: true };
  }

  // Bloqueo total de historial / autocompletado en TODOS los formularios del sitio
  function hardenFormsNoHistory(rootEl) {
    const scope = rootEl || document;
    if (!scope || !scope.querySelectorAll) return;

    scope.querySelectorAll('form').forEach((form) => {
      form.setAttribute('autocomplete', 'off');
    });

    scope.querySelectorAll('input, textarea, select').forEach((el) => {
      el.setAttribute('autocomplete', 'off');
      if (el.tagName !== 'SELECT') {
        el.setAttribute('autocorrect', 'off');
        el.setAttribute('autocapitalize', 'off');
        el.setAttribute('spellcheck', 'false');
      }
    });
  }

  function clearAllFormsMemory() {
    if (!document || !document.querySelectorAll) return;
    document.querySelectorAll('form').forEach((form) => {
      try { form.reset(); } catch (_) {}
    });
  }

  // Jamás expone direcciones corporativas en el DOM (anti-scraping total)
  function hydrateProtectedEmails() {
    // Mantiene únicamente etiquetas institucionales sin revelar direcciones en el DOM.
  }

  // ---------------- CARGA DE CONFIGURACIÓN CENTRALIZADA ----------------
  async function fetchJsonSafe(path) {
    if (global.location.protocol === 'file:') throw new Error('Local file protocol');
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 3500);
    try {
      const cacheBust = `?v=${Math.floor(Date.now() / 60000)}`;
      const response = await fetch(`${path}${cacheBust}`, {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(t);
    }
  }

  async function init() {
    hardenFormsNoHistory();
    try {
      const cfg = await fetchJsonSafe('./data/config.json');
      if (cfg && cfg.company) {
        const mergedBackend = { ...FALLBACK_CONFIG.backend, ...(cfg.backend || {}) };
        if (mergedBackend.formSubmitHash && !isValidFormSubmitHash(mergedBackend.formSubmitHash)) {
          mergedBackend.formSubmitHash = '';
        }
        const mergedSecurity = {
          ...FALLBACK_CONFIG.security,
          ...(cfg.security || {}),
          allowedExtensions: Object.freeze(
            Array.isArray(cfg.security && cfg.security.allowedExtensions)
              ? cfg.security.allowedExtensions
              : FALLBACK_CONFIG.security.allowedExtensions
          )
        };
        const mergedAnalytics = { ...FALLBACK_CONFIG.analytics, ...(cfg.analytics || {}) };
        if (mergedAnalytics.ga4MeasurementId && !isValidGa4Id(mergedAnalytics.ga4MeasurementId)) {
          mergedAnalytics.ga4MeasurementId = '';
        }
        activeConfig = Object.freeze({
          company: Object.freeze({ ...FALLBACK_CONFIG.company, ...cfg.company }),
          security: Object.freeze(mergedSecurity),
          backend: Object.freeze(mergedBackend),
          analytics: Object.freeze(mergedAnalytics),
          simulator: Object.freeze({ ...FALLBACK_CONFIG.simulator, ...(cfg.simulator || {}) })
        });
      }
    } catch (_) {
      activeConfig = FALLBACK_CONFIG;
    }
    initAnalytics(activeConfig.analytics && activeConfig.analytics.ga4MeasurementId);
    return { config: activeConfig };
  }

  function getConfig() {
    return activeConfig;
  }

  // ---------------- ENRUTAMIENTO Y UTILIDADES COMUNES (DRY) ----------------
  function getRouting(portal) {
    const emails = getAllEmails();
    const customHash = (activeConfig.backend && activeConfig.backend.formSubmitHash || '').trim();
    const endpointTarget = isValidFormSubmitHash(customHash) ? customHash : emails.mesadepartes;
    const endpoint = `${decodeChars(API_PARTS.mail)}${endpointTarget}`;

    if (portal === 'empresas') {
      return {
        to: emails.sostenibilidad,
        cc: `${emails.gerencia},${emails.mesadepartes}`,
        ajaxCc: `${emails.sostenibilidad},${emails.gerencia}`,
        allEmails: [emails.mesadepartes, emails.sostenibilidad, emails.gerencia],
        endpoint
      };
    }
    return {
      to: emails.mesadepartes,
      cc: `${emails.gerencia},${emails.sostenibilidad}`,
      ajaxCc: `${emails.gerencia},${emails.sostenibilidad}`,
      allEmails: [emails.mesadepartes, emails.gerencia, emails.sostenibilidad],
      endpoint
    };
  }

  function normalizeLeadPayload(raw) {
    const r = raw || {};
    return {
      portal: sanitizeText(r.portal, 30),
      code: sanitizeText(r.code, 40),
      service: sanitizeText(r.service, 160),
      docType: sanitizeText(r.docType, 120),
      organization: sanitizeText(r.organization, 180),
      senderName: sanitizeText(r.senderName, 140),
      detail: sanitizeMultiline(r.detail, 1200),
      docLink: sanitizeHttpUrl(r.docLink),
      contact: sanitizePhone(r.contact) || sanitizeEmail(r.contact),
      replyEmail: sanitizeEmail(r.replyEmail),
      plainSummary: r.plainSummary ? sanitizeMultiline(r.plainSummary, 1600) : ''
    };
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.add('hidden'), 2600);
  }

  function copyText(text, successMsg) {
    if (!text) return;
    const msg = successMsg || 'Copiado al portapapeles';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(msg));
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(msg);
  }

  function generateCode(prefix) {
    const year = new Date().getFullYear();
    let rand;
    if (global.crypto && global.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      global.crypto.getRandomValues(arr);
      rand = 1000 + (arr[0] % 9000);
    } else {
      rand = Math.floor(1000 + Math.random() * 9000);
    }
    return `${prefix}-${year}-${rand}`;
  }

  function buildMailtoUrl(rawPayload) {
    const payload = normalizeLeadPayload(rawPayload);
    const route = getRouting(payload.portal);
    const co = activeConfig.company || FALLBACK_CONFIG.company;
    const PORTAL_LABELS = {
      mesadepartes: 'Mesa de Partes Virtual',
      reclamo: 'Quejas y Reclamos (Ley N° 29571)',
      gobierno: 'Gobierno / Control Patrimonial (OCP)',
      empresas: 'Empresas / Gestión Ambiental EO-RS'
    };
    const portalLabel = PORTAL_LABELS[payload.portal] || PORTAL_LABELS.empresas;

    const subject =
      payload.portal === 'mesadepartes' || payload.portal === 'reclamo'
        ? `[${payload.code}] ${payload.docType || 'Mesa de Partes'} — ${payload.organization}`
        : `[${payload.code}] ${payload.portal === 'gobierno' ? 'OCP / Subasta' : payload.service} — ${payload.organization}`;

    const bodyText = payload.plainSummary
      ? `Estimado equipo de ${co.legalName} (${co.minamRegistry}):\n\n${payload.plainSummary}\n\nEnviado desde el portal oficial de ${co.legalName}.`
      : [
          `Estimado equipo de ${co.legalName} (${co.minamRegistry}):`,
          '',
          `Código de registro: ${payload.code}`,
          `Canal: ${portalLabel}`,
          payload.docType ? `Tipo de documento: ${payload.docType}` : `Servicio / Modalidad: ${payload.service}`,
          `Remitente / Entidad: ${payload.organization}`,
          payload.senderName ? `Responsable: ${payload.senderName}` : null,
          `Asunto / Alcance: ${payload.detail}`,
          payload.docLink ? `Enlace de documento: ${payload.docLink}` : null,
          payload.contact ? `Contacto directo: ${payload.contact}` : null,
          payload.replyEmail ? `Correo de respuesta: ${payload.replyEmail}` : null,
          '',
          `Enviado desde el portal oficial de ${co.legalName}.`
        ].filter(Boolean).join('\n');

    return `mailto:${route.to}?cc=${encodeURIComponent(route.cc)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
  }

  // Abre el cliente de correo SOLO al clic humano sin dejar correos en el DOM
  function openSecureMailto(rawPayload) {
    const url = buildMailtoUrl(rawPayload);
    if (url && url.startsWith('mailto:')) {
      global.location.href = url;
    }
  }

  function buildGithubIssueUrl(rawPayload) {
    const repo = (activeConfig.backend.githubRepo || '').trim();
    if (!isTrustedGithubRepo(repo)) return null;
    const p = normalizeLeadPayload(rawPayload);
    const serviceOrDoc = p.docType || p.service;
    const template = p.portal === 'gobierno' ? 'subasta-gobierno.yml' : 'solicitud-esg.yml';
    const title = `[${p.code}] ${p.organization} — ${serviceOrDoc}`;
    const body = [
      `### Registro ${p.code}`,
      `- **Canal:** ${p.portal}`,
      `- **Tipo / Servicio:** ${serviceOrDoc}`,
      `- **Organización / Entidad:** ${p.organization}`,
      p.senderName ? `- **Responsable:** ${p.senderName}` : '',
      `- **Detalle / Asunto:** ${p.detail}`,
      p.docLink ? `- **Documento:** ${p.docLink}` : '',
      p.contact ? `- **Contacto:** ${p.contact}` : '',
      p.replyEmail ? `- **Correo:** ${p.replyEmail}` : ''
    ].filter(Boolean).join('\n');
    return `https://github.com/${repo}/issues/new?template=${encodeURIComponent(template)}&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  }

  // ---------------- TRANSPORTE HTTP SEGURO (DRY) ----------------
  async function postFormSubmit(endpoint, options, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || getSecurity().timeoutMs);
    try {
      const res = await fetch(endpoint, { method: 'POST', ...options, signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      const ok = res.ok && (data.success === 'true' || data.success === true);
      return { ok, data, status: res.status };
    } finally {
      clearTimeout(timer);
    }
  }

  function postJsonFast(endpoint, payloadObj, timeoutMs) {
    return postFormSubmit(endpoint, {
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payloadObj)
    }, timeoutMs);
  }

  function postMultipartFast(endpoint, fieldsObj, file, timeoutMs) {
    const formData = new FormData();
    Object.entries(fieldsObj).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') formData.append(k, String(v));
    });
    if (file) formData.append('attachment', file, sanitizeText(file.name, 140));
    return postFormSubmit(endpoint, {
      headers: { Accept: 'application/json' },
      body: formData
    }, timeoutMs || 9500);
  }

  async function dispatchLead(rawPayload) {
    const guard = checkSubmissionGuard(
      rawPayload && rawPayload.portal,
      rawPayload && rawPayload.honeypot,
      rawPayload ? Object.values(rawPayload) : []
    );
    const payload = normalizeLeadPayload(rawPayload);
    const githubIssueUrl = buildGithubIssueUrl(payload);

    if (!guard.ok) {
      return { delivered: false, mode: guard.reason, message: guard.message, githubIssueUrl };
    }

    if (global.location.protocol === 'file:') {
      return { delivered: false, mode: 'local-preview', message: 'Mensaje enviado', githubIssueUrl };
    }

    const route = getRouting(payload.portal);
    const body = {
      _subject: `[${payload.code}] ${payload.portal === 'gobierno' ? 'OCP / Gobierno' : payload.service} — ${payload.organization}`,
      _cc: route.ajaxCc,
      _template: 'table',
      _captcha: 'false',
      name: payload.organization,
      Codigo_Registro: payload.code,
      Canal: payload.portal === 'gobierno' ? 'Gobierno (OCP / DGA-MEF)' : 'Empresas (B2B / EO-RS)',
      Tipo_o_Servicio: payload.docType || payload.service,
      Remitente_Organizacion: payload.organization,
      Responsable: payload.senderName || 'No especificado',
      Asunto_o_Alcance: payload.detail,
      ...(payload.docLink ? { Enlace_Documento: payload.docLink } : {}),
      ...(payload.replyEmail ? { email: payload.replyEmail } : {}),
      Telefono_Contacto: payload.contact || 'No especificado',
      Fecha_Hora_Lima: new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' })
    };

    try {
      const result = await postJsonFast(route.endpoint, body, getSecurity().timeoutMs);
      return {
        delivered: result.ok,
        mode: result.ok ? 'email-ajax' : 'mailto-fallback',
        message: 'Mensaje enviado',
        githubIssueUrl
      };
    } catch (_) {
      return { delivered: false, mode: 'mailto-fallback', message: 'Mensaje enviado', githubIssueUrl };
    }
  }

  async function dispatchMesaPartes(channel, fields, file) {
    const guard = checkSubmissionGuard(channel, '', fields ? Object.values(fields) : []);
    if (!guard.ok) {
      return { delivered: false, mode: guard.reason, message: guard.message };
    }

    if (global.location.protocol === 'file:') {
      return { delivered: false, mode: 'local-preview', message: 'Mensaje enviado' };
    }

    const route = getRouting('mesadepartes');
    const sec = getSecurity();
    const maxAjaxBytes = Math.floor((sec.maxAjaxAttachmentMB || 4.2) * 1024 * 1024);
    const enrichedFields = {
      ...fields,
      _cc: route.ajaxCc,
      _template: 'table',
      _captcha: 'false',
      name: sanitizeText(fields.Entidad_Empresa || fields.Administrado || fields.Solicitante || 'Mesa de Partes Virtual', 140)
    };

    if (file && file.size > maxAjaxBytes) {
      try {
        const res = await postJsonFast(route.endpoint, {
          ...enrichedFields,
          Archivo_Adjunto: `${sanitizeText(file.name, 140)} (${(file.size / (1024 * 1024)).toFixed(2)} MB — envío directo por correo o enlace)`
        }, sec.timeoutMs);
        return { delivered: res.ok, mode: res.ok ? 'json-heavy-file' : 'mailto-fallback', message: 'Mensaje enviado' };
      } catch (_) {
        return { delivered: false, mode: 'mailto-fallback', message: 'Mensaje enviado' };
      }
    }

    if (file) {
      try {
        const mp = await postMultipartFast(route.endpoint, enrichedFields, file, 9500);
        if (mp.ok) return { delivered: true, mode: 'multipart-ajax', message: 'Mensaje enviado' };
      } catch (_) {}
      try {
        const fb = await postJsonFast(route.endpoint, {
          ...enrichedFields,
          Archivo_Adjunto: `${sanitizeText(file.name, 140)} (verificar adjunto vía correo de respaldo)`
        }, 5500);
        return { delivered: fb.ok, mode: fb.ok ? 'json-fallback' : 'mailto-fallback', message: 'Mensaje enviado' };
      } catch (_) {
        return { delivered: false, mode: 'mailto-fallback', message: 'Mensaje enviado' };
      }
    }

    try {
      const res = await postJsonFast(route.endpoint, enrichedFields, sec.timeoutMs);
      return { delivered: res.ok, mode: res.ok ? 'email-ajax' : 'mailto-fallback', message: 'Mensaje enviado' };
    } catch (_) {
      return { delivered: false, mode: 'mailto-fallback', message: 'Mensaje enviado' };
    }
  }

  // ---------------- VALIDACIÓN DE ARCHIVOS (MAGIC BYTES REALES) ----------------
  async function validateFileMagicBytes(file, ext) {
    const expected = MAGIC_SIGNATURES[ext];
    if (!expected) return false;
    try {
      const slice = file.slice(0, 8);
      const bytes = new Uint8Array(await slice.arrayBuffer());
      return expected.some((sig) => sig.every((b, idx) => bytes[idx] === b));
    } catch (_) {
      return false;
    }
  }

  // ---------------- VALIDACIÓN SUNAT MÓDULO 11 + CONSULTA RUC ----------------
  function isValidRucChecksum(ruc) {
    const clean = String(ruc || '').trim();
    if (!/^(10|15|17|20)\d{9}$/.test(clean)) return false;
    const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += Number(clean[i]) * weights[i];
    const check = (11 - (sum % 11)) % 10;
    return check === Number(clean[10]);
  }

  async function lookupRuc(rawRuc) {
    const ruc = sanitizeDocId(rawRuc).replace(/\D/g, '');
    if (!isValidRucChecksum(ruc)) {
      return { ok: false, found: false, reason: 'invalid_ruc', ruc };
    }
    if (!ruc.startsWith('20')) {
      return { ok: true, found: false, reason: 'natural_person', ruc };
    }
    if (rucCache.has(ruc)) return rucCache.get(ruc);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), getSecurity().rucLookupTimeoutMs || 5500);
    try {
      const res = await fetch(`${decodeChars(API_PARTS.ruc)}${encodeURIComponent(ruc)}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      if (res.status === 404) return { ok: false, found: false, reason: 'not_found', ruc };
      if (!res.ok) return { ok: true, found: false, reason: 'unavailable', ruc };

      const data = await res.json();
      const result = {
        ok: true,
        found: Boolean(data && data.razon_social),
        ruc,
        razonSocial: sanitizeText(data && data.razon_social, 180),
        estado: sanitizeText(data && data.estado, 40),
        condicion: sanitizeText(data && data.condicion, 40),
        direccion: sanitizeText(data && data.direccion, 200)
      };
      if (result.found) rucCache.set(ruc, result);
      return result;
    } catch (_) {
      return { ok: true, found: false, reason: 'unavailable', ruc };
    } finally {
      clearTimeout(timer);
    }
  }

  // Limpieza automática de formularios al cargar, salir o volver con botón Atrás (bfcache)
  document.addEventListener('DOMContentLoaded', () => {
    hardenFormsNoHistory();
  });
  global.addEventListener('pageshow', (e) => {
    hardenFormsNoHistory();
    if (e && e.persisted) clearAllFormsMemory();
  });
  global.addEventListener('pagehide', clearAllFormsMemory);

  global.ColanBackend = Object.freeze({
    init,
    getConfig,
    getRouting,
    resolveEmail,
    hydrateProtectedEmails,
    hardenFormsNoHistory,
    trackEvent,
    dispatchLead,
    dispatchMesaPartes,
    buildMailtoUrl,
    openSecureMailto,
    buildGithubIssueUrl,
    containsAttackPayload,
    sanitizeText,
    sanitizeMultiline,
    sanitizeEmail,
    sanitizePhone,
    sanitizeDocId,
    sanitizeHttpUrl,
    validateFileMagicBytes,
    checkRateLimit,
    isValidRucChecksum,
    lookupRuc,
    showToast,
    copyText,
    generateCode
  });
})(window);
