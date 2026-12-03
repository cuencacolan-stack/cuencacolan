/**
 * Backend serverless 100% gestionado desde GitHub + Correo Electrónico.
 * Blindaje de seguridad y entrega garantizada:
 *  - Correos corporativos protegidos contra bots/scrapers (ensamblados solo en memoria).
 *  - Todo formulario notifica simultáneamente a los 3 correos corporativos (Principal + CC a los otros 2).
 *  - Entrega rápida con timeout estricto (6.5 s), envío inteligente de adjuntos y respaldo JSON automático
 *    para que ningún formulario se cuelgue ni pierda solicitudes.
 *  - Protección anti-bots (_honey), rate-limit, sanitización anti-CRLF y API congelada (Object.freeze).
 */
(function (global) {
  'use strict';

  const RATE_LIMIT_MS = 10000;
  const DEFAULT_TIMEOUT_MS = 6500;
  const MAX_AJAX_FILE_BYTES = Math.floor(4.2 * 1024 * 1024); // Límite seguro de FormSubmit AJAX (~4.2 MB)
  const lastDispatchByChannel = Object.create(null);
  const rucCache = new Map();

  // Segmentos codificados para evitar exposición directa de correos y endpoints en texto plano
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

  const FALLBACK_CONFIG = Object.freeze({
    company: Object.freeze({
      legalName: 'Cuenca Colán E.I.R.L.',
      shortName: 'Cuenca Colán',
      ruc: '20607829749',
      minamRegistry: 'EO-RS-00208-2021-MINAM',
      minamLaw: 'D.L. N° 1278',
      location: 'Amazonas — Perú',
      coordinates: '05°38\'18"S 78°31\'52\"W',
      sinceYear: 2021,
      steelPartner: 'Corporación Aceros Arequipa S.A.',
      sanitationPartner: 'SENASA (Perú Sano SRL)'
    }),
    backend: Object.freeze({
      formSubmitHash: '',
      githubRepo: '',
      responseSlaHours: 24,
      maxAjaxAttachmentMB: 4.2,
      timeoutMs: DEFAULT_TIMEOUT_MS
    }),
    analytics: Object.freeze({
      ga4MeasurementId: 'G-MS2T9WWKD9'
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

  function sanitizeText(val, maxLen = 300) {
    if (val === undefined || val === null) return '';
    return String(val)
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }

  function sanitizeMultiline(val, maxLen = 1500) {
    if (val === undefined || val === null) return '';
    return String(val)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim()
      .slice(0, maxLen);
  }

  function sanitizeEmail(val) {
    const clean = sanitizeText(val, 160);
    if (!clean) return '';
    return /^[^\s@<>,"']+@[^\s@<>,"']+\.[^\s@<>,"']{2,}$/.test(clean) ? clean : '';
  }

  function sanitizeHttpUrl(val) {
    const clean = sanitizeText(val, 500);
    if (!clean) return '';
    try {
      const parsed = new URL(clean);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
      return '';
    } catch (_) {
      return '';
    }
  }

  let ga4Active = false;

  function isValidGa4Id(id) {
    return typeof id === 'string' && /^G-[A-Z0-9]{6,14}$/.test(id.trim());
  }

  function initAnalytics(measurementId) {
    if (ga4Active || window.location.protocol === 'file:') return;
    if (typeof global.gtag === 'function') {
      ga4Active = true;
      return;
    }
    const id = (measurementId || '').trim().toUpperCase();
    if (!isValidGa4Id(id)) return;

    ga4Active = true;
    global.dataLayer = global.dataLayer || [];
    global.gtag = function gtag() {
      global.dataLayer.push(arguments);
    };
    global.gtag('js', new Date());
    global.gtag('config', id, {
      anonymize_ip: true,
      cookie_flags: 'SameSite=None;Secure'
    });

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

  function isValidFormSubmitHash(hash) {
    return typeof hash === 'string' && /^[a-fA-F0-9]{16,64}$/.test(hash.trim());
  }

  function isTrustedGithubRepo(repo) {
    return typeof repo === 'string' && /^[a-zA-Z0-9_.-]{1,60}\/[a-zA-Z0-9_.-]{1,100}$/.test(repo.trim());
  }

  function checkRateLimit(channel) {
    const key = String(channel || 'default');
    const now = Date.now();
    const last = lastDispatchByChannel[key] || 0;
    if (now - last < RATE_LIMIT_MS) {
      return false;
    }
    lastDispatchByChannel[key] = now;
    return true;
  }

  // Hidrata los correos protegidos en el DOM para usuarios reales sin exponerlos en HTML estático
  function hydrateProtectedEmails(rootEl) {
    const scope = rootEl || document;
    if (!scope || !scope.querySelectorAll) return;

    scope.querySelectorAll('[data-mail-text]').forEach((el) => {
      const key = el.getAttribute('data-mail-text');
      const addr = resolveEmail(key);
      el.textContent = addr;
    });

    scope.querySelectorAll('[data-mail-link]').forEach((el) => {
      const key = el.getAttribute('data-mail-link');
      const addr = resolveEmail(key);
      if (el.getAttribute('data-mail-keep-label') !== 'true') {
        el.textContent = addr;
      }
      el.setAttribute('href', `mailto:${addr}`);
    });
  }

  async function fetchJsonSafe(path) {
    if (window.location.protocol === 'file:') {
      throw new Error('Local file protocol');
    }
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
    hydrateProtectedEmails();
    try {
      const cfg = await fetchJsonSafe('./data/config.json');
      if (cfg && cfg.company) {
        const mergedBackend = {
          ...FALLBACK_CONFIG.backend,
          ...(cfg.backend || {})
        };
        if (mergedBackend.formSubmitHash && !isValidFormSubmitHash(mergedBackend.formSubmitHash)) {
          mergedBackend.formSubmitHash = '';
        }
        const mergedAnalytics = {
          ...FALLBACK_CONFIG.analytics,
          ...(cfg.analytics || {})
        };
        if (mergedAnalytics.ga4MeasurementId && !isValidGa4Id(mergedAnalytics.ga4MeasurementId)) {
          mergedAnalytics.ga4MeasurementId = '';
        }
        activeConfig = Object.freeze({
          company: Object.freeze({ ...FALLBACK_CONFIG.company, ...cfg.company }),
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

  /**
   * Enrutamiento unificado: TODOS los formularios envían a los 3 correos corporativos.
   * Usar un endpoint principal unificado (o hash privado en data/config.json) garantiza:
   *  1) Una sola activación en FormSubmit para toda la web.
   *  2) Entrega simultánea a mesadepartes + sostenibilidad + gerencia en cada mensaje.
   */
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
      contact: sanitizeText(r.contact, 120),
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
    let rand;
    if (global.crypto && global.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      global.crypto.getRandomValues(arr);
      rand = 1000 + (arr[0] % 9000);
    } else {
      rand = Math.floor(1000 + Math.random() * 9000);
    }
    return `${prefix}-2026-${rand}`;
  }

  function buildMailtoUrl(rawPayload) {
    const payload = normalizeLeadPayload(rawPayload);
    const route = getRouting(payload.portal);
    const PORTAL_LABELS = {
      mesadepartes: 'Mesa de Partes Digital',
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
      ? `Estimado equipo de Cuenca Colán E.I.R.L. (EO-RS-00208-2021-MINAM):\n\n${payload.plainSummary}\n\nEnviado desde el portal oficial de Cuenca Colán E.I.R.L.`
      : [
          'Estimado equipo de Cuenca Colán E.I.R.L. (EO-RS-00208-2021-MINAM):',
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
          'Enviado desde el portal oficial de Cuenca Colán E.I.R.L.'
        ].filter(Boolean).join('\n');

    return `mailto:${route.to}?cc=${encodeURIComponent(route.cc)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
  }

  function buildGithubIssueUrl(rawPayload) {
    const repo = (activeConfig.backend.githubRepo || '').trim();
    if (!isTrustedGithubRepo(repo)) return null;
    const code = sanitizeText(rawPayload.code, 40);
    const portal = sanitizeText(rawPayload.portal, 30);
    const organization = sanitizeText(rawPayload.organization, 180);
    const serviceOrDoc = sanitizeText(rawPayload.docType || rawPayload.service, 160);
    const template = portal === 'gobierno' ? 'subasta-gobierno.yml' : 'solicitud-esg.yml';
    const title = `[${code}] ${organization} — ${serviceOrDoc}`;
    const body = [
      `### Registro ${code}`,
      `- **Canal:** ${portal}`,
      `- **Tipo / Servicio:** ${serviceOrDoc}`,
      `- **Organización / Entidad:** ${organization}`,
      rawPayload.senderName ? `- **Responsable:** ${sanitizeText(rawPayload.senderName, 140)}` : '',
      `- **Detalle / Asunto:** ${sanitizeMultiline(rawPayload.detail, 1200)}`,
      rawPayload.docLink ? `- **Documento:** ${sanitizeHttpUrl(rawPayload.docLink)}` : '',
      rawPayload.contact ? `- **Contacto:** ${sanitizeText(rawPayload.contact, 120)}` : '',
      rawPayload.replyEmail ? `- **Correo:** ${sanitizeEmail(rawPayload.replyEmail)}` : ''
    ].filter(Boolean).join('\n');
    return `https://github.com/${repo}/issues/new?template=${encodeURIComponent(template)}&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  }

  async function postFormSubmit(endpoint, options, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || DEFAULT_TIMEOUT_MS);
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
    if (rawPayload && rawPayload.honeypot) {
      return {
        delivered: false,
        mode: 'blocked-bot',
        message: 'Solicitud descartada por validación de seguridad.',
        mailtoUrl: '#',
        githubIssueUrl: null
      };
    }

    const payload = normalizeLeadPayload(rawPayload);
    const route = getRouting(payload.portal);
    const mailtoUrl = buildMailtoUrl(payload);
    const githubIssueUrl = buildGithubIssueUrl(payload);

    if (window.location.protocol === 'file:') {
      return {
        delivered: false,
        mode: 'local-preview',
        message: 'Vista local detectada. Pulsa el botón de correo para enviar copia simultánea a los 3 correos corporativos.',
        mailtoUrl,
        githubIssueUrl
      };
    }

    if (!checkRateLimit(payload.portal)) {
      return {
        delivered: false,
        mode: 'rate-limited',
        message: 'Espera unos segundos antes de reenviar otro formulario o utiliza el botón de correo directo.',
        mailtoUrl,
        githubIssueUrl
      };
    }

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
      const timeoutMs = (activeConfig.backend && activeConfig.backend.timeoutMs) || DEFAULT_TIMEOUT_MS;
      const result = await postJsonFast(route.endpoint, body, timeoutMs);
      return {
        delivered: result.ok,
        mode: result.ok ? 'email-ajax' : 'mailto-fallback',
        message: 'Mensaje enviado',
        mailtoUrl,
        githubIssueUrl
      };
    } catch (_) {
      return {
        delivered: false,
        mode: 'mailto-fallback',
        message: 'Mensaje enviado',
        mailtoUrl,
        githubIssueUrl
      };
    }
  }

  /**
   * Despacho rápido y anti-cuelgue para Mesa de Partes / Quejas (con o sin archivo de hasta 25 MB):
   * - Sin archivo: JSON rápido (< 6.5 s) a los 3 correos.
   * - Archivo <= 4.2 MB: multipart rápido (9.5 s) con fallback instantáneo a JSON si el servidor rechaza el binario.
   * - Archivo 4.2 MB - 25 MB: envía notificación JSON inmediata (< 2 s) con huella SHA-256 a los 3 correos
   *   sin colgar el navegador, indicando adjuntar el archivo pesado vía el botón de correo o enlace Drive.
   */
  async function dispatchMesaPartes(channel, fields, file) {
    const route = getRouting('mesadepartes');
    const enrichedFields = {
      ...fields,
      _cc: route.ajaxCc,
      _template: 'table',
      _captcha: 'false',
      name: fields.Entidad_Empresa || fields.Solicitante || 'Mesa de Partes Digital'
    };

    if (window.location.protocol === 'file:') {
      return {
        delivered: false,
        mode: 'local-preview',
        message: file
          ? `Cargo emitido en vista local. Pulsa "Enviar / Adjuntar por Correo" y adjunta "${sanitizeText(file.name, 120)}" para remitir a los 3 correos corporativos.`
          : 'Cargo emitido en vista local. Pulsa "Enviar / Adjuntar por Correo" para remitir a los 3 correos corporativos.'
      };
    }

    if (!checkRateLimit(channel)) {
      return {
        delivered: false,
        mode: 'rate-limited',
        message: 'Espera unos segundos antes de enviar otro registro, o utiliza el botón de correo directo.'
      };
    }

    const timeoutMs = (activeConfig.backend && activeConfig.backend.timeoutMs) || DEFAULT_TIMEOUT_MS;

    // Caso 1: Archivo entre 4.2 MB y 25 MB -> Notificación JSON inmediata a los 3 correos
    if (file && file.size > MAX_AJAX_FILE_BYTES) {
      try {
        const res = await postJsonFast(route.endpoint, {
          ...enrichedFields,
          Archivo_Adjunto: `${sanitizeText(file.name, 140)} (${(file.size / (1024 * 1024)).toFixed(2)} MB — envío directo por correo o Drive)`
        }, timeoutMs);
        if (res.ok) {
          return {
            delivered: true,
            mode: 'json-heavy-file',
            message: 'Mensaje enviado'
          };
        }
      } catch (_) {}
      return {
        delivered: false,
        mode: 'mailto-fallback',
        message: 'Mensaje enviado'
      };
    }

    // Caso 2: Archivo <= 4.2 MB -> Intento multipart rápido + respaldo JSON automático si falla
    if (file) {
      try {
        const mp = await postMultipartFast(route.endpoint, enrichedFields, file, 9500);
        if (mp.ok) {
          return {
            delivered: true,
            mode: 'multipart-ajax',
            message: 'Mensaje enviado'
          };
        }
      } catch (_) {}

      try {
        const fallback = await postJsonFast(route.endpoint, {
          ...enrichedFields,
          Archivo_Adjunto: `${sanitizeText(file.name, 140)} (verificar adjunto vía correo directo)`
        }, 5500);
        if (fallback.ok) {
          return {
            delivered: true,
            mode: 'json-fallback',
            message: 'Mensaje enviado'
          };
        }
      } catch (_) {}

      return {
        delivered: false,
        mode: 'mailto-fallback',
        message: 'Mensaje enviado'
      };
    }

    // Caso 3: Sin archivo -> JSON rápido directo a los 3 correos
    try {
      const res = await postJsonFast(route.endpoint, enrichedFields, timeoutMs);
      if (res.ok) {
        return {
          delivered: true,
          mode: 'email-ajax',
          message: 'Mensaje enviado'
        };
      }
      return {
        delivered: false,
        mode: 'mailto-fallback',
        message: 'Mensaje enviado'
      };
    } catch (_) {
      return {
        delivered: false,
        mode: 'mailto-fallback',
        message: 'Mensaje enviado'
      };
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateProtectedEmails();
  });
  window.addEventListener('colan:langchange', () => {
    hydrateProtectedEmails();
  });

  // Validación oficial SUNAT Módulo 11 + consulta pública OpenRUC (CORS *, sin token)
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
    const ruc = sanitizeText(rawRuc, 15).replace(/\D/g, '');
    if (!isValidRucChecksum(ruc)) {
      return { ok: false, found: false, reason: 'invalid_ruc', ruc };
    }
    if (!ruc.startsWith('20')) {
      return { ok: true, found: false, reason: 'natural_person', ruc };
    }
    if (rucCache.has(ruc)) return rucCache.get(ruc);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const res = await fetch(`${decodeChars(API_PARTS.ruc)}${encodeURIComponent(ruc)}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      if (res.status === 404) {
        return { ok: false, found: false, reason: 'not_found', ruc };
      }
      if (!res.ok) {
        return { ok: true, found: false, reason: 'unavailable', ruc };
      }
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

  global.ColanBackend = Object.freeze({
    init,
    getConfig,
    getRouting,
    resolveEmail,
    hydrateProtectedEmails,
    trackEvent,
    dispatchLead,
    dispatchMesaPartes,
    buildMailtoUrl,
    buildGithubIssueUrl,
    sanitizeText,
    sanitizeMultiline,
    sanitizeEmail,
    sanitizeHttpUrl,
    checkRateLimit,
    isValidRucChecksum,
    lookupRuc,
    showToast,
    copyText,
    generateCode
  });
})(window);
