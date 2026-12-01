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

  // Segmentos codificados para evitar recolección automática de correos en GitHub o HTML estático
  const MAIL_PARTS = Object.freeze({
    d: [99, 117, 101, 110, 99, 97, 99, 111, 108, 97, 110, 46, 112, 101],
    sostenibilidad: [115, 111, 115, 116, 101, 110, 105, 98, 105, 108, 105, 100, 97, 100],
    gerencia: [103, 101, 114, 101, 110, 99, 105, 97],
    mesadepartes: [109, 101, 115, 97, 100, 101, 112, 97, 114, 116, 101, 115]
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
      steelPartner: 'Aceros Arequipa S.A.',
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
    const endpoint = `https://formsubmit.co/ajax/${endpointTarget}`;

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

  function buildMailtoUrl(rawPayload) {
    const payload = {
      portal: sanitizeText(rawPayload.portal, 30),
      code: sanitizeText(rawPayload.code, 40),
      service: sanitizeText(rawPayload.service, 160),
      docType: sanitizeText(rawPayload.docType, 120),
      organization: sanitizeText(rawPayload.organization, 180),
      senderName: sanitizeText(rawPayload.senderName, 140),
      detail: sanitizeMultiline(rawPayload.detail, 1200),
      docLink: sanitizeHttpUrl(rawPayload.docLink),
      contact: sanitizeText(rawPayload.contact, 120),
      replyEmail: sanitizeEmail(rawPayload.replyEmail),
      plainSummary: rawPayload.plainSummary ? sanitizeMultiline(rawPayload.plainSummary, 1600) : ''
    };

    const route = getRouting(payload.portal);
    const portalLabel =
      payload.portal === 'mesadepartes'
        ? 'Mesa de Partes Digital'
        : payload.portal === 'reclamo'
          ? 'Quejas y Reclamos (Ley N° 29571)'
          : payload.portal === 'gobierno'
            ? 'Gobierno / Control Patrimonial (OCP)'
            : 'Empresas / Gestión Ambiental EO-RS';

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

  async function postJsonFast(endpoint, payloadObj, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || DEFAULT_TIMEOUT_MS);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(payloadObj),
        signal: controller.signal
      });
      const data = await res.json().catch(() => ({}));
      const isSuccess = res.ok && (data.success === 'true' || data.success === true);
      return { ok: isSuccess, data, status: res.status };
    } finally {
      clearTimeout(timer);
    }
  }

  async function postMultipartFast(endpoint, fieldsObj, file, timeoutMs) {
    const formData = new FormData();
    Object.entries(fieldsObj).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') formData.append(k, String(v));
    });
    if (file) {
      formData.append('attachment', file, sanitizeText(file.name, 140));
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 9500);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
        signal: controller.signal
      });
      const data = await res.json().catch(() => ({}));
      const isSuccess = res.ok && (data.success === 'true' || data.success === true);
      return { ok: isSuccess, data, status: res.status };
    } finally {
      clearTimeout(timer);
    }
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

    const payload = {
      portal: sanitizeText(rawPayload.portal, 30),
      code: sanitizeText(rawPayload.code, 40),
      service: sanitizeText(rawPayload.service, 160),
      docType: sanitizeText(rawPayload.docType, 120),
      organization: sanitizeText(rawPayload.organization, 180),
      senderName: sanitizeText(rawPayload.senderName, 140),
      detail: sanitizeMultiline(rawPayload.detail, 1200),
      docLink: sanitizeHttpUrl(rawPayload.docLink),
      contact: sanitizeText(rawPayload.contact, 120),
      replyEmail: sanitizeEmail(rawPayload.replyEmail)
    };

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
      Telefono_Contacto: payload.contact || 'No especificado',
      Fecha_Hora_Lima: new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' })
    };

    if (payload.replyEmail) {
      body.email = payload.replyEmail;
    }

    try {
      const timeoutMs = (activeConfig.backend && activeConfig.backend.timeoutMs) || DEFAULT_TIMEOUT_MS;
      const result = await postJsonFast(route.endpoint, body, timeoutMs);
      if (result.ok) {
        return {
          delivered: true,
          mode: 'email-ajax',
          message: 'Enviado con éxito a los 3 correos corporativos (Mesa de Partes, Gerencia y Sostenibilidad).',
          mailtoUrl,
          githubIssueUrl
        };
      }
      const rawMsg = String((result.data && result.data.message) || '');
      const needsAct = /activat|confirm/i.test(rawMsg);
      return {
        delivered: false,
        mode: needsAct ? 'needs-activation' : 'mailto-fallback',
        message: needsAct
          ? 'Activación pendiente (1 sola vez): abre el correo "Activate Form" en Mesa de Partes (revisa también Spam) para habilitar este dominio. Mientras tanto usa el botón de correo directo.'
          : `Registro ${payload.code} listo. Pulsa el botón de correo para remitir copia inmediata a los 3 buzones corporativos.`,
        mailtoUrl,
        githubIssueUrl
      };
    } catch (_) {
      return {
        delivered: false,
        mode: 'mailto-fallback',
        message: `Registro ${payload.code} generado. Usa el botón de correo para enviar copia inmediata a los 3 buzones corporativos.`,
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

    // Caso 1: Archivo entre 4.2 MB y 25 MB -> Notificación JSON inmediata a los 3 correos (evita cuelgues por tope serverless)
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
            message: 'Cargo y huella SHA-256 enviados a los 3 correos corporativos. Como el archivo supera 4.2 MB, pulsa "Enviar / Adjuntar por Correo" para adjuntar el documento completo.'
          };
        }
      } catch (_) {}
      return {
        delivered: false,
        mode: 'mailto-fallback',
        message: 'Cargo generado con huella SHA-256. Pulsa "Enviar / Adjuntar por Correo" para adjuntar el archivo y remitirlo a los 3 correos corporativos.'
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
            message: 'Documento adjunto y cargo enviados con éxito a los 3 correos corporativos (Mesa de Partes, Gerencia y Sostenibilidad).'
          };
        }
      } catch (_) {}

      // Respaldo inmediato en JSON para que los 3 correos reciban los datos sí o sí
      try {
        const fallback = await postJsonFast(route.endpoint, {
          ...enrichedFields,
          Archivo_Adjunto: `${sanitizeText(file.name, 140)} (verificar adjunto vía correo directo)`
        }, 5500);
        if (fallback.ok) {
          return {
            delivered: true,
            mode: 'json-fallback',
            message: 'Datos y huella SHA-256 enviados a los 3 correos corporativos. Para asegurar la entrega del archivo adjunto, pulsa también "Enviar / Adjuntar por Correo".'
          };
        }
      } catch (_) {}

      return {
        delivered: false,
        mode: 'mailto-fallback',
        message: 'Cargo registrado con huella SHA-256. Pulsa "Enviar / Adjuntar por Correo" para enviar el archivo a los 3 correos corporativos.'
      };
    }

    // Caso 3: Sin archivo -> JSON rápido directo a los 3 correos
    try {
      const res = await postJsonFast(route.endpoint, enrichedFields, timeoutMs);
      if (res.ok) {
        return {
          delivered: true,
          mode: 'email-ajax',
          message: 'Enviado con éxito a los 3 correos corporativos (Mesa de Partes, Gerencia y Sostenibilidad).'
        };
      }
      const rawMsg = String((res.data && res.data.message) || '');
      const needsAct = /activat|confirm/i.test(rawMsg);
      return {
        delivered: false,
        mode: needsAct ? 'needs-activation' : 'mailto-fallback',
        message: needsAct
          ? 'Activación pendiente (1 sola vez): abre el correo "Activate Form" en Mesa de Partes (revisa también Spam) para habilitar este dominio. Mientras tanto usa "Enviar / Adjuntar por Correo".'
          : 'Cargo registrado. Pulsa "Enviar / Adjuntar por Correo" para remitir copia directa a los 3 correos corporativos.'
      };
    } catch (_) {
      return {
        delivered: false,
        mode: 'mailto-fallback',
        message: 'Cargo registrado. Pulsa "Enviar / Adjuntar por Correo" para remitir copia directa a los 3 correos corporativos.'
      };
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateProtectedEmails();
  });
  window.addEventListener('colan:langchange', () => {
    hydrateProtectedEmails();
  });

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
    checkRateLimit
  });
})(window);
