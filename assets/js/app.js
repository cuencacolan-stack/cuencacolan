/**
 * Cuenca Colán E.I.R.L. — Controlador Interactivo de Portales,
 * Simulador ESG, Video Hero Dual, Registro QR en Vivo y Formularios.
 */
(function () {
  'use strict';

  const state = {
    portal: 'empresas',
    activeSector: 'banca',
    activeGovModality: 'vehiculos',
    empService: 'Campaña ESG y Valorización Amazónica (100% Deducible)',
    empPrefix: 'ESG',
    empLastSummary: '',
    gobService: 'Subasta Pública / Restringida de Vehículos y Maquinaria (Chatarra)',
    gobKey: 'vehiculos',
    gobLastSummary: '',
    simBudget: 10000,
    videoPaused: false
  };

  function isEnglish() {
    return window.ColanI18n && window.ColanI18n.getLang() === 'en';
  }

  const SECTOR_DATA = {
    banca: {
      badge: 'Regulación SBS / SMV · NIIF S1–S2',
      code: 'Lista B Basilea B1010 / B1020',
      title: 'Valorización Material Auditable para Reportes ESG de Bancos y Cajas',
      desc: 'Las entidades financieras (Banca Múltiple, CMAC, CRAC y Cooperativas) acreditan desempeño ambiental verificable sin desviar recursos internos. Ejecutamos jornadas patrocinadas de recolección y valorización siderúrgica de residuos metálicos en Amazonas y entregamos métricas auditables de economía circular y emisiones evitadas (t CO₂e) para su Memoria Anual.',
      ctaText: 'Solicitar Propuesta para Sector Financiero',
      service: 'Campaña ESG y Valorización Amazónica (100% Deducible)',
      prefix: 'ESG',
      placeholder: 'Memoria SMV o campaña ESG',
      deliverables: [
        '<strong>Factura de servicio de gestión ambiental</strong> 100% deducible de IR (Art. 37 LIR) y crédito fiscal IGV.',
        '<strong>Ticket de balanza calibrada</strong> de ingreso directo a planta Corporación Aceros Arequipa S.A.',
        '<strong>Constancia de Valorización EO-RS</strong> con registro fotográfico GPS y cálculo de t CO₂e evitado.'
      ]
    },
    seguros: {
      badge: 'Contingencias Viales 24/7 · Eje IIRSA Norte',
      code: 'Anexo 01 MINAM + Desinfección SENASA',
      title: 'Atención de Contingencias Viales y Valorización Ambiental 24/7',
      desc: 'Operamos en dos frentes críticos para aseguradoras y ajustadores: ejecutamos campañas ESG deducibles en Amazonas y desplegamos cuadrillas de respuesta inmediata ante volcaduras y siniestros en la carretera Fernando Belaúnde Terry, cerrando el expediente ambiental de campo en 24 horas.',
      ctaText: 'Solicitar Homologación 24/7',
      service: 'Atención de Contingencias Viales y Salvataje (24/7)',
      prefix: 'SAL',
      placeholder: 'Ruta o ubicación',
      deliverables: [
        '<strong>Limpieza de vía y recolección autorizada</strong> de residuos de siniestro (Anexo 01 del Registro EO-RS).',
        '<strong>Desinfección vehicular respaldada por SENASA</strong> para trasbordo seguro vía Perú Sano SRL.',
        '<strong>Informe técnico fotográfico GPS</strong>, Guías de Remisión Electrónicas (GRE) y Constancia EO-RS.'
      ]
    },
    retail: {
      badge: 'Huella de Carbono Perú · MINAM',
      code: 'Trazabilidad de Valorización Material',
      title: 'Economía Circular Verificable para Retail, Telecom y Empresas B',
      desc: 'Las marcas de consumo masivo y organizaciones adheridas a Perú Sostenible o Huella de Carbono Perú obtienen proyectos de valorización tangibles con respaldo industrial comprobable. Cada jornada incluye material audiovisual georreferenciado en Amazonas y trazabilidad completa en balanza.',
      ctaText: 'Solicitar Propuesta ESG',
      service: 'Campaña ESG y Valorización Amazónica (100% Deducible)',
      prefix: 'ESG',
      placeholder: 'Campaña o huella MINAM',
      deliverables: [
        '<strong>Registro audiovisual y fotográfico GPS</strong> documentando la intervención ambiental en campo.',
        '<strong>Constancia de Valorización EO-RS</strong> respaldada por ticket de planta Corporación Aceros Arequipa S.A.',
        '<strong>Deducibilidad tributaria integral</strong> bajo Orden de Servicio ambiental formal.'
      ]
    },
    operaciones: {
      badge: 'D.L. N° 1278 · Declaración SIGERSOL / OEFA',
      code: 'Cuadros 03, 04 y 06 del Registro EO-RS',
      title: 'Evacuación de Lodos No Peligrosos y Aceites Vegetales Usados (AVU)',
      desc: 'Para contratistas de obra, hoteles y concesionarios de alimentación en el nororiente que requieren acreditar la recolección, transporte y disposición final de lodos de PTAP/PTAR y biodigestores (Cuadro 06) o Aceites Vegetales Usados (AVU) ante OEFA y autoridades locales.',
      ctaText: 'Solicitar Retiro Técnico en Obra',
      service: 'Evacuación y Disposición Final de Lodos No Peligrosos (Cuadro 06)',
      prefix: 'LOD',
      placeholder: 'Volumen estimado',
      deliverables: [
        '<strong>Transporte en unidades inscritas EO-RS</strong> con Guías de Remisión Electrónicas (GRE) Remitente y Transportista.',
        '<strong>Certificado de Disposición Final en relleno sanitario autorizado</strong> e informe técnico suscrito por Ingeniero Ambiental.',
        '<strong>Sustento técnico auditable</strong> para la Declaración Anual de Residuos No Municipales en SIGERSOL (OEFA).'
      ]
    }
  };

  const GOV_MODALITIES = {
    vehiculos: {
      badge: 'Subasta Pública o Restringida · DGA–MEF',
      code: 'Lista B Basilea B1010 / B1020',
      title: 'Adquisición de Flotas Vehiculares y Maquinaria en Estado de Chatarra',
      desc: 'Participamos en subastas de Direcciones Regionales de Transportes (DRTC), Gobiernos Regionales y Municipalidades para adquirir unidades vehiculares y maquinaria pesada dadas de baja, garantizando su retiro rápido y valorización siderúrgica formal.',
      ctaText: 'Solicitar Carpeta de Postor para Vehículos',
      service: 'Subasta Pública / Restringida de Vehículos y Maquinaria (Chatarra)',
      deliverables: [
        '<strong>Constancia de abono previo</strong> a la Cuenta Única del Tesoro (CUT) o cuenta institucional.',
        '<strong>Guías de Remisión Electrónicas (GRE)</strong> y Constancia de Valorización EO-RS conforme al D.L. N° 1278.',
        '<strong>Acta de Entrega–Recepción</strong> lista para archivo de Control Patrimonial y OCI.'
      ]
    },
    chatarra: {
      badge: 'Disposición Final Patrimonial · Dir. 0006-2021-EF/54.01',
      code: 'Metales Ferrosos Lista B B1010 / B1020',
      title: 'Enajenación de Chatarra Ferrosa, Mobiliario y Estructuras Metálicas',
      desc: 'Adquirimos lotes cerrados de mobiliario metálico, tuberías, coberturas y estructuras dadas de baja por entidades públicas, con abono previo y despeje integral de almacenes con logística propia.',
      ctaText: 'Solicitar Postura para Chatarra Ferrosa',
      service: 'Enajenación de Chatarra Ferrosa y Estructuras Metálicas (B1010/B1020)',
      deliverables: [
        '<strong>Postura económica formal</strong> alineada a las bases administrativas de la entidad.',
        '<strong>Pesaje verificado y transparente</strong> con reportes documentados para el comité.',
        '<strong>Trazabilidad en planta siderúrgica</strong> autorizada (Corporación Aceros Arequipa S.A.).'
      ]
    },
    raee: {
      badge: 'Donación sin pago · Dir. 001-2020-EF/54.01',
      code: 'Sistema de Manejo RAEE + EO-RS Cuadro 05',
      title: 'Retiro y Transporte Formal de Bienes RAEE (Donación sin Pago)',
      desc: 'Conforme a la Directiva N° 001-2020-EF/54.01, la entidad pública transfiere los bienes RAEE en donación gratuita a favor de un Sistema de Manejo de RAEE; Cuenca Colán E.I.R.L. ejecuta la recolección, transporte y valorización como Operador EO-RS autorizado (Cuadro 05 MINAM) en coordinación con el Sistema de Manejo designado, sin contraprestación económica ni observaciones de asesoría jurídica u OCI.',
      ctaText: 'Solicitar Retiro Gratuito de RAEE',
      service: 'Donación / Retiro Gratuito de Bienes RAEE (Sin Pago · Dir. 001-2020-EF/54.01)',
      deliverables: [
        '<strong>Blindaje normativo Dir. 001-2020-EF/54.01:</strong> donación gratuita a través de Sistema de Manejo de RAEE y ejecución operativa por nuestra EO-RS autorizada (sin compraventa comercial).',
        '<strong>Habilitación expresa Cuadro 05 MINAM</strong> en nuestro Registro Autoritativo EO-RS-00208-2021-MINAM/VMGA/DGRS y flota inscrita.',
        '<strong>Acta de Entrega–Recepción RAEE y Constancia de Manejo EO-RS</strong> listas para cierre patrimonial OCP y auditorías de OCI.'
      ]
    },
    desarme: {
      badge: 'Cuadrilla SCTR + Saneamiento SENASA',
      code: 'Oxicorte, Estiba y Desinfección Post-Retiro',
      title: 'Desmantelamiento, Corte Técnico y Liberación Sanitaria de Depósitos',
      desc: 'Para bienes voluminosos, vehículos siniestrados o estructuras metálicas ancladas. Desplegamos cuadrilla propia cubierta con SCTR (Salud y Pensión) y sumamos la ventaja exclusiva de nuestro consorcio: servicio opcional de desinfección y control sanitario post-retiro autorizado por SENASA (Perú Sano SRL) tras vaciar almacenes antiguos.',
      ctaText: 'Solicitar Visita Técnica de Desmantelamiento',
      service: 'Acreditación y Carpeta Legal de Postor EO-RS para Padrón OCP',
      deliverables: [
        '<strong>Cuadrilla cubierta con SCTR (Salud y Pensión)</strong>, EPP normado y supervisión técnica de trabajo seguro en obra.',
        '<strong>Saneamiento y desinfección opcional post-retiro (SENASA · Perú Sano SRL)</strong> para dejar depósitos antiguos libres de plagas y listos para reutilización.',
        '<strong>Responsabilidad laboral y ambiental al 100%</strong> asumida por Cuenca Colán E.I.R.L. durante toda la intervención.'
      ]
    }
  };

  const SERVICE_QUICKFILLS = {
    ESG: ['Piloto ESG Amazonas', 'Reporte SMV / NIIF', 'Huella de Carbono MINAM'],
    SAL: ['Emergencia en ruta', 'Homologación 24/7', 'Desinfección SENASA'],
    LOD: ['Lodos PTAP / PTAR', 'Limpieza biodigestores', 'Declaración SIGERSOL'],
    ACE: ['Comedor industrial', 'Hotel / catering', 'Recolección mensual']
  };

  const SECTOR_DATA_EN = {
    banca: {
      badge: 'SBS / SMV Regulation · IFRS S1–S2',
      code: 'Basel List B B1010 / B1020',
      title: 'Auditable Material Valorization for Banks & Credit Unions ESG Reports',
      desc: 'Financial institutions (Banks, Municipal Credit Unions, and Cooperatives) prove verifiable environmental impact without diverting internal resources. We execute sponsored scrap-metal collection and steel-mill recycling campaigns in Amazonas and deliver auditable circular-economy and avoided CO₂e metrics for your Annual Report.',
      ctaText: 'Request Financial Sector Proposal',
      service: 'Amazon ESG & Valorization Campaign (100% Tax-Deductible)',
      prefix: 'ESG',
      placeholder: 'SMV report or ESG campaign',
      deliverables: [
        '<strong>Environmental management invoice</strong> 100% deductible from Income Tax (Art. 37 LIR) + VAT credit.',
        '<strong>Calibrated weighbridge ticket</strong> from direct intake at Corporación Aceros Arequipa S.A.',
        '<strong>EO-RS Valorization Certificate</strong> with GPS photographic evidence and avoided t CO₂e calculation.'
      ]
    },
    seguros: {
      badge: '24/7 Road Contingencies · IIRSA North Corridor',
      code: 'MINAM Annex 01 + SENASA Disinfection',
      title: '24/7 Road Contingency Response & Environmental Valorization',
      desc: 'We serve insurers and loss adjusters on two critical fronts: tax-deductible ESG campaigns in Amazonas and rapid-response crews for rollovers and accidents along the Fernando Belaúnde Terry highway, closing the field environmental dossier within 24 hours.',
      ctaText: 'Request 24/7 Vendor Approval',
      service: '24/7 Road Contingencies & Salvage',
      prefix: 'SAL',
      placeholder: 'Route or location',
      deliverables: [
        '<strong>Authorized road cleanup and collection</strong> of incident waste (MINAM EO-RS Annex 01).',
        '<strong>SENASA-backed vehicle disinfection</strong> for safe cargo transfer via Perú Sano SRL.',
        '<strong>GPS photographic technical report</strong>, EO-RS waybills, and Valorization / Disposal Certificate.'
      ]
    },
    retail: {
      badge: 'Peru Carbon Footprint · MINAM',
      code: 'Material Valorization Traceability',
      title: 'Verifiable Circular Economy for Retail, Telecom & B Corps',
      desc: 'Consumer brands and organizations participating in Perú Sostenible or Peru Carbon Footprint gain tangible recycling projects with full industrial backing. Every campaign includes geo-tagged audiovisual assets from Amazonas and calibrated mill weighbridge proof.',
      ctaText: 'Request ESG Proposal',
      service: 'Amazon ESG & Valorization Campaign (100% Tax-Deductible)',
      prefix: 'ESG',
      placeholder: 'ESG campaign or MINAM footprint',
      deliverables: [
        '<strong>Geo-tagged video and photo documentation</strong> of the environmental field operation.',
        '<strong>EO-RS Valorization Certificate</strong> backed by Corporación Aceros Arequipa S.A. weighbridge tickets.',
        '<strong>Full tax deductibility</strong> under a formal B2B environmental Service Order.'
      ]
    },
    operaciones: {
      badge: 'L.D. No. 1278 · SIGERSOL / OEFA Reporting',
      code: 'EO-RS Schedules 03, 04 & 06',
      title: 'Non-Hazardous Sludge Evacuation & Used Cooking Oil (UCO)',
      desc: 'For engineering contractors, hotels, and industrial caterers in northern Peru requiring certified collection, transport, and final disposal of WTP/WWTP/biodigester sludge (Schedule 06) and Used Cooking Oil (UCO) in compliance with OEFA.',
      ctaText: 'Request Field Technical Pickup',
      service: 'Non-Hazardous Sludge Evacuation & Disposal (Schedule 06)',
      prefix: 'LOD',
      placeholder: 'Estimated volume',
      deliverables: [
        '<strong>Transport in MINAM-registered EO-RS fleet</strong> with Electronic Waybills (GRE — Sender & Carrier).',
        '<strong>Final Disposal Certificate from an authorized sanitary landfill</strong> plus technical report signed by a licensed Environmental Engineer.',
        '<strong>Auditable compliance proof</strong> ready for annual SIGERSOL non-municipal waste filing (OEFA).'
      ]
    }
  };

  const GOV_MODALITIES_EN = {
    vehiculos: {
      badge: 'Public or Restricted Auction · DGA–MEF',
      code: 'Basel List B B1010 / B1020',
      title: 'Acquisition of Decommissioned State Vehicle Fleets & Machinery',
      desc: 'We participate in auctions held by Regional Transport Directorates, Regional Governments, and Municipalities to acquire decommissioned vehicles and heavy machinery, guaranteeing rapid removal and formal steel-mill valorization.',
      ctaText: 'Request Bidder Folder for Vehicles',
      service: 'Public / Restricted Auction of Vehicles & Machinery (Scrap)',
      deliverables: [
        '<strong>Upfront bank transfer receipt</strong> into the Treasury Single Account (CUT) or entity account.',
        '<strong>EO-RS Waybills</strong> and Valorization Certificate compliant with Legislative Decree No. 1278.',
        '<strong>Signed Handover Minutes</strong> ready for OCP and OCI audit archiving.'
      ]
    },
    chatarra: {
      badge: 'Public Asset Disposal · Dir. 0006-2021-EF/54.01',
      code: 'Ferrous Scrap List B B1010 / B1020',
      title: 'Acquisition of Ferrous Scrap, Metal Furniture & Structures',
      desc: 'We purchase closed lots of decommissioned metal furniture, pipes, roofing, and structural steel from public entities, with upfront payment and complete warehouse clearance using our own logistics.',
      ctaText: 'Request Ferrous Scrap Bid',
      service: 'Acquisition of Ferrous Scrap & Metal Structures (B1010/B1020)',
      deliverables: [
        '<strong>Formal economic bid</strong> aligned with the entity\'s administrative auction terms.',
        '<strong>Transparent weighing</strong> with documented reports for the evaluation committee.',
        '<strong>Steel-mill traceability</strong> at Corporación Aceros Arequipa S.A.'
      ]
    },
    raee: {
      badge: 'No-Cost Donation · Dir. 001-2020-EF/54.01',
      code: 'WEEE Management System + EO-RS Schedule 05',
      title: 'Formal Removal & Transport of WEEE / E-Waste (No-Cost Donation)',
      desc: 'Under Directive No. 001-2020-EF/54.01, public entities donate WEEE assets free of charge to an authorized WEEE Management System; Cuenca Colán E.I.R.L. executes collection, transport, and valorization as an authorized EO-RS operator (MINAM Schedule 05) in coordination with the designated Management System—zero payment and zero legal/OCI observations.',
      ctaText: 'Request No-Cost WEEE Removal',
      service: 'WEEE / E-Waste No-Cost Donation & Removal (Dir. 001-2020-EF/54.01)',
      deliverables: [
        '<strong>Dir. 001-2020-EF/54.01 compliance:</strong> no-cost donation channeled via an authorized WEEE Management System with field execution by our EO-RS (never commercial purchase).',
        '<strong>Express MINAM Schedule 05 authorization</strong> under EO-RS-00208-2021-MINAM/VMGA/DGRS and registered fleet.',
        '<strong>WEEE Handover Minutes & EO-RS Certificate</strong> ready for OCP closure and OCI audits.'
      ]
    },
    desarme: {
      badge: 'SCTR Crew + SENASA Sanitation',
      code: 'Torch-Cutting, Rigging & Post-Clearance Disinfection',
      title: 'Technical Dismantling & Sanitary Clearance of Public Yards',
      desc: 'For oversized assets, wrecked vehicles, or anchored structures. We deploy our own SCTR-insured crew (Health & Pension) plus our consortium\'s unique edge: optional SENASA-authorized post-clearance disinfection and pest sanitation (Perú Sano SRL) after clearing aging state depots.',
      ctaText: 'Request Technical Inspection',
      service: 'EO-RS Legal Bidder Folder for OCP Registry',
      deliverables: [
        '<strong>SCTR-insured crew (Health & Pension)</strong>, certified PPE, and on-site safety supervision.',
        '<strong>Optional post-clearance disinfection & sanitation (SENASA · Perú Sano SRL)</strong> leaving cleared warehouses sanitary and ready for reuse.',
        '<strong>100% labor and environmental responsibility</strong> assumed by Cuenca Colán E.I.R.L.'
      ]
    }
  };

  const SERVICE_QUICKFILLS_EN = {
    ESG: ['Amazon ESG Pilot', 'SMV / IFRS Report', 'MINAM Carbon Footprint'],
    SAL: ['Highway emergency', '24/7 vendor approval', 'SENASA disinfection'],
    LOD: ['WTP / WWTP sludge', 'Biodigester cleaning', 'SIGERSOL filing'],
    ACE: ['Industrial canteen', 'Hotel / catering', 'Monthly pickup']
  };

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.add('hidden'), 2600);
  }

  function generateCode(prefix) {
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-2026-${rand}`;
  }

  function replayAnimation(el) {
    if (!el) return;
    el.classList.remove('step-fade');
    void el.offsetWidth;
    el.classList.add('step-fade');
  }

  // ---------------- HEADER SCROLL STATE ----------------
  function initHeaderScroll() {
    const header = document.getElementById('site-header');
    if (!header) return;
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 48);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---------------- CONTROL DE VIDEO HERO (LIGERO EN MÓVIL + AUTOPLAY GARANTIZADO) ----------------
  function shouldUseLightweightVideo() {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn && (conn.saveData || /2g|3g/i.test(String(conn.effectiveType || '')))) return true;
    return window.innerWidth < 1024;
  }

  function ensureVideoSource(video) {
    if (!video) return;
    const targetSrc = shouldUseLightweightVideo()
      ? video.getAttribute('data-mobile-src')
      : video.getAttribute('data-hd-src');
    if (!targetSrc) return;
    if (video.dataset.loadedSrc === targetSrc) return;

    video.dataset.loadedSrc = targetSrc;
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('muted', '');
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', 'true');
    video.preload = 'auto';
    video.src = targetSrc;
    video.load();
  }

  function forcePlayVideo(video) {
    if (!video || state.videoPaused) return;
    ensureVideoSource(video);
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('muted', '');
    video.playsInline = true;
    video.loop = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Si el navegador móvil pausa autoplay hasta interacción, reintentar al primer toque o scroll
        const resumeOnGesture = () => {
          if (!state.videoPaused) {
            video.muted = true;
            video.play().catch(() => {});
          }
          window.removeEventListener('pointerdown', resumeOnGesture);
          window.removeEventListener('touchstart', resumeOnGesture);
          window.removeEventListener('scroll', resumeOnGesture);
          window.removeEventListener('keydown', resumeOnGesture);
        };
        window.addEventListener('pointerdown', resumeOnGesture, { once: true, passive: true });
        window.addEventListener('touchstart', resumeOnGesture, { once: true, passive: true });
        window.addEventListener('scroll', resumeOnGesture, { once: true, passive: true });
        window.addEventListener('keydown', resumeOnGesture, { once: true, passive: true });
      });
    }
  }

  function initHeroVideoAutoplay() {
    ['hero-video-empresas', 'hero-video-gobierno'].forEach((id) => {
      const video = document.getElementById(id);
      if (!video) return;
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute('muted', '');
      video.playsInline = true;
      video.addEventListener('loadeddata', () => {
        const isActive = (state.portal === 'empresas' && id === 'hero-video-empresas') ||
          (state.portal === 'gobierno' && id === 'hero-video-gobierno');
        if (isActive) forcePlayVideo(video);
      });
      video.addEventListener('canplay', () => {
        const isActive = (state.portal === 'empresas' && id === 'hero-video-empresas') ||
          (state.portal === 'gobierno' && id === 'hero-video-gobierno');
        if (isActive && video.paused) forcePlayVideo(video);
      });
    });

    // Asegurar carga óptima inmediata del video inicial (ligero en móvil, HD en escritorio)
    const vEmp = document.getElementById('hero-video-empresas');
    if (vEmp) {
      if (shouldUseLightweightVideo()) {
        vEmp.dataset.loadedSrc = vEmp.getAttribute('data-mobile-src');
      } else {
        ensureVideoSource(vEmp);
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !state.videoPaused) syncHeroVideos();
    });
  }

  function syncHeroVideos() {
    const vEmp = document.getElementById('hero-video-empresas');
    const vGob = document.getElementById('hero-video-gobierno');
    if (!vEmp || !vGob) return;

    const isEmp = state.portal === 'empresas';
    vEmp.classList.toggle('is-active', isEmp);
    vEmp.classList.toggle('is-inactive', !isEmp);
    vGob.classList.toggle('is-active', !isEmp);
    vGob.classList.toggle('is-inactive', isEmp);

    if (!state.videoPaused) {
      const active = isEmp ? vEmp : vGob;
      const inactive = isEmp ? vGob : vEmp;
      forcePlayVideo(active);
      inactive.pause();
    }
  }

  window.toggleHeroVideo = function () {
    const vEmp = document.getElementById('hero-video-empresas');
    const vGob = document.getElementById('hero-video-gobierno');
    const btn = document.getElementById('video-toggle-btn');
    state.videoPaused = !state.videoPaused;

    if (state.videoPaused) {
      if (vEmp) vEmp.pause();
      if (vGob) vGob.pause();
      if (btn) btn.textContent = isEnglish() ? '[ Play video ]' : '[ Reproducir video ]';
    } else {
      syncHeroVideos();
      if (btn) btn.textContent = isEnglish() ? '[ Pause video ]' : '[ Pausar video ]';
    }
  };

  function updateHeroEyebrow() {
    const isEmp = state.portal === 'empresas';
    const el = document.getElementById('hero-eyebrow');
    if (el) {
      if (isEnglish()) {
        el.textContent = isEmp
          ? 'MINAM Authorized Waste Operator (EO-RS) · Environmental Management & Valorization'
          : 'MINAM Authorized EO-RS · Directive No. 0006-2021-EF/54.01 (DGA–MEF)';
      } else {
        el.textContent = isEmp
          ? 'Registro Autoritativo EO-RS MINAM · Gestión y Valorización de Residuos'
          : 'EO-RS Habilitada MINAM · Directiva N° 0006-2021-EF/54.01 (DGA–MEF)';
      }
    }
    const ftCta = document.getElementById('footer-cta-link');
    if (ftCta) {
      if (isEnglish()) {
        ftCta.textContent = isEmp ? 'Request Proposal ↓' : 'Request EO-RS Folder ↓';
      } else {
        ftCta.textContent = isEmp ? 'Solicitar Propuesta ↓' : 'Solicitar Carpeta EO-RS ↓';
      }
    }
  }

  // ---------------- CAMBIO DE PORTAL (EMPRESAS | GOBIERNO) ----------------
  window.switchPortal = function (portal) {
    state.portal = portal === 'gobierno' ? 'gobierno' : 'empresas';
    const isEmp = state.portal === 'empresas';

    document.body.setAttribute('data-portal', state.portal);

    document.getElementById('hero-copy-empresas').classList.toggle('hidden', !isEmp);
    document.getElementById('hero-copy-gobierno').classList.toggle('hidden', isEmp);

    document.getElementById('portal-empresas').classList.toggle('hidden', !isEmp);
    document.getElementById('portal-gobierno').classList.toggle('hidden', isEmp);

    // Garantizar visibilidad inmediata de todos los bloques del portal activo
    const activeContainer = document.getElementById(isEmp ? 'portal-empresas' : 'portal-gobierno');
    if (activeContainer) {
      activeContainer.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
    }

    document.getElementById('intake-empresas').classList.toggle('hidden', !isEmp);
    document.getElementById('intake-gobierno').classList.toggle('hidden', isEmp);

    updateHeroEyebrow();

    document.getElementById('tab-empresas').setAttribute('aria-selected', String(isEmp));
    document.getElementById('tab-gobierno').setAttribute('aria-selected', String(!isEmp));

    syncHeroVideos();
    if (window.ColanBackend && window.ColanBackend.trackEvent) {
      window.ColanBackend.trackEvent('switch_portal', { portal: state.portal });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ---------------- SIMULADOR ESG & DEDUCCIÓN SUNAT ----------------
  window.updateEsgSimulator = function (val) {
    const cfg = window.ColanBackend.getConfig().simulator;
    const budget = Number(val);
    state.simBudget = budget;

    const tons = (budget / 1000) * cfg.tonsPerThousandSoles;
    const co2 = tons * cfg.co2FactorPerTon;
    const taxShield = budget * cfg.sunatIrRate;

    document.getElementById('sim-budget-display').textContent = `S/ ${budget.toLocaleString('es-PE')}`;
    document.getElementById('sim-tons').textContent = `${tons.toFixed(2)} t`;
    document.getElementById('sim-co2').textContent = `${co2.toFixed(2)} t CO₂e`;
    document.getElementById('sim-tax').textContent = `S/ ${Math.round(taxShield).toLocaleString('es-PE')}`;
  };

  window.applySimulatedPackage = function () {
    const cfg = window.ColanBackend.getConfig().simulator;
    const tons = ((state.simBudget / 1000) * cfg.tonsPerThousandSoles).toFixed(2);
    const budgetText = `Campaña ESG S/ ${state.simBudget.toLocaleString('es-PE')} (~${tons} t valorizadas)`;
    window.selectEmpService('Campaña ESG y Valorización Amazónica (100% Deducible)', 'ESG', 'Memoria SMV o campaña ESG');
    document.getElementById('emp-detail').value = budgetText;
    document.getElementById('solicitud').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // ---------------- SELECTOR DE SECTORES (EMPRESAS) ----------------
  window.selectSectorTab = function (key) {
    const dict = isEnglish() ? SECTOR_DATA_EN : SECTOR_DATA;
    const data = dict[key];
    if (!data) return;
    state.activeSector = key;

    ['banca', 'seguros', 'retail', 'operaciones'].forEach((k) => {
      const btn = document.getElementById(`sec-tab-${k}`);
      if (btn) btn.setAttribute('aria-selected', String(k === key));
    });

    const spotlight = document.getElementById('sector-spotlight');
    replayAnimation(spotlight);

    document.getElementById('sec-badge').textContent = data.badge;
    document.getElementById('sec-code').textContent = data.code;
    document.getElementById('sec-title').textContent = data.title;
    document.getElementById('sec-desc').textContent = data.desc;

    const cta = document.getElementById('sec-cta');
    cta.innerHTML = `${data.ctaText} <span aria-hidden="true">→</span>`;
    cta.onclick = () => window.quickSelectEmp(data.service, data.prefix, data.placeholder);

    document.getElementById('sec-deliverables').innerHTML = data.deliverables
      .map((item) => `<li class="py-3.5 flex items-baseline gap-4"><span class="font-mono-code text-xs text-accent font-bold">✓</span><span>${item}</span></li>`)
      .join('');
  };

  // ---------------- SELECTOR DE MODALIDADES (GOBIERNO) ----------------
  window.selectGovTab = function (key) {
    const dict = isEnglish() ? GOV_MODALITIES_EN : GOV_MODALITIES;
    const data = dict[key];
    if (!data) return;
    state.activeGovModality = key;

    ['vehiculos', 'chatarra', 'raee', 'desarme'].forEach((k) => {
      const btn = document.getElementById(`gov-tab-${k}`);
      if (btn) btn.setAttribute('aria-selected', String(k === key));
    });

    const spotlight = document.getElementById('gov-spotlight');
    replayAnimation(spotlight);

    document.getElementById('gov-m-badge').textContent = data.badge;
    document.getElementById('gov-m-code').textContent = data.code;
    document.getElementById('gov-m-title').textContent = data.title;
    document.getElementById('gov-m-desc').textContent = data.desc;

    const cta = document.getElementById('gov-m-cta');
    cta.innerHTML = `${data.ctaText} <span aria-hidden="true">→</span>`;
    cta.onclick = () => window.quickSelectGob(data.service);

    document.getElementById('gov-m-deliverables').innerHTML = data.deliverables
      .map((item) => `<li class="py-3.5 flex items-baseline gap-4"><span class="font-mono-code text-xs text-accent font-bold">✓</span><span>${item}</span></li>`)
      .join('');
  };

  const EMP_NOTES = {
    ESG: {
      es: 'Entregable: factura deducible del IR (Art. 37 LIR), ticket de balanza Corporación Aceros Arequipa S.A., evidencia GPS y Constancia EO-RS con cálculo de t CO₂e.',
      en: 'Deliverable: income-tax deductible invoice (Art. 37 LIR), Corporación Aceros Arequipa S.A. weighbridge ticket, GPS proof & EO-RS Certificate with t CO₂e.'
    },
    SAL: {
      es: 'Entregable: atención vial 24/7 en el eje Belaúnde Terry, limpieza Anexo 01 MINAM, desinfección SENASA, Guías GRE e informe fotográfico en 24 h.',
      en: 'Deliverable: 24/7 road response along Belaúnde Terry corridor, MINAM Annex 01 cleanup, SENASA disinfection, GRE waybills & 24h photo report.'
    },
    LOD: {
      es: 'Entregable: evacuación de lodos PTAP/PTAR y biodigestores (Cuadro 06), Guías GRE y Certificado de Disposición Final en relleno sanitario autorizado para SIGERSOL.',
      en: 'Deliverable: PTAP/PTAR & biodigester sludge removal (Schedule 06), GRE waybills & authorized sanitary landfill Disposal Certificate for SIGERSOL.'
    },
    ACE: {
      es: 'Entregable: recolección programada de aceite vegetal usado (AVU) en comedores, hoteles o agroempresas, Guías GRE y Constancia de Valorización EO-RS.',
      en: 'Deliverable: scheduled used cooking oil (UCO) collection for catering, hotels & agribusiness, GRE waybills & EO-RS Valorization Certificate.'
    }
  };

  const GOB_NOTES = {
    vehiculos: {
      es: 'Compra de vehículos y maquinaria dados de baja con abono previo del 100% a la cuenta del Estado (Dir. 0006-2021-EF/54.01).',
      en: 'Acquisition of decommissioned vehicles & machinery with 100% upfront payment to State account (Dir. 0006-2021-EF/54.01).'
    },
    chatarra: {
      es: 'Enajenación de chatarra ferrosa y estructuras metálicas Lista B B1010/B1020 con abono previo y pesaje certificado.',
      en: 'Ferrous scrap & metal structures disposal (Basel B1010/B1020) with upfront payment and certified weighing.'
    },
    raee: {
      es: 'Donación gratuita vía Sistema de Manejo de RAEE con recolección y valorización por nuestra EO-RS autorizada (Cuadro 05 MINAM · Dir. 001-2020-EF/54.01).',
      en: 'No-cost donation via an authorized WEEE Management System with collection & valorization by our EO-RS (MINAM Schedule 05 · Dir. 001-2020-EF/54.01).'
    },
    carpeta: {
      es: 'Envío de RUC, Registro Autoritativo EO-RS MINAM indeterminado y ficha técnica de postor para padrón OCP.',
      en: 'Delivery of Tax ID (RUC), active indefinite MINAM EO-RS Registry, and technical bidder profile for OCP.'
    }
  };

  function syncEmpSwitchTabs(codePrefix) {
    document.querySelectorAll('[data-emp-switch]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-emp-switch') === codePrefix));
    });
    const noteEl = document.getElementById('emp-service-note');
    const note = EMP_NOTES[codePrefix] || EMP_NOTES.ESG;
    if (noteEl && note) noteEl.textContent = isEnglish() ? note.en : note.es;
  }

  function detectGobKey(serviceName) {
    const s = String(serviceName || '').toLowerCase();
    if (s.includes('raee') || s.includes('weee')) return 'raee';
    if ((s.includes('chatarra') && s.includes('ferrosa')) || s.includes('ferrous')) return 'chatarra';
    if (s.includes('carpeta') || s.includes('padrón') || s.includes('folder')) return 'carpeta';
    return 'vehiculos';
  }

  function syncGobSwitchTabs(key) {
    document.querySelectorAll('[data-gob-switch]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-gob-switch') === key));
    });
    const noteEl = document.getElementById('gob-service-note');
    const note = GOB_NOTES[key] || GOB_NOTES.vehiculos;
    if (noteEl && note) noteEl.textContent = isEnglish() ? note.en : note.es;
  }

  window.quickSelectEmp = function (serviceName, codePrefix, detailPlaceholder) {
    if (state.portal !== 'empresas') window.switchPortal('empresas');
    window.selectEmpService(serviceName, codePrefix, detailPlaceholder);
    document.getElementById('solicitud').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  window.quickSelectGob = function (serviceName) {
    if (state.portal !== 'gobierno') window.switchPortal('gobierno');
    window.selectGobService(serviceName);
    document.getElementById('solicitud').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // ---------------- FORMULARIO DIRECTO EMPRESAS (1 PANTALLA) ----------------
  window.switchEmpServiceInline = function (serviceName, codePrefix, detailPlaceholder) {
    state.empService = serviceName;
    state.empPrefix = codePrefix || 'ESG';
    const detailInput = document.getElementById('emp-detail');
    if (detailInput && detailPlaceholder) detailInput.placeholder = detailPlaceholder;
    syncEmpSwitchTabs(state.empPrefix);
  };

  window.selectEmpService = function (serviceName, codePrefix, detailPlaceholder) {
    window.switchEmpServiceInline(serviceName, codePrefix, detailPlaceholder);
    document.getElementById('emp-step-2').classList.remove('hidden');
    document.getElementById('emp-step-3').classList.add('hidden');
    setTimeout(() => document.getElementById('emp-company').focus(), 120);
  };

  window.submitEmpForm = async function (event) {
    event.preventDefault();
    const honey = document.getElementById('emp-honey');
    if (honey && honey.value) return;

    const company = document.getElementById('emp-company').value.trim();
    const senderName = document.getElementById('emp-sender').value.trim();
    const rawDetail = document.getElementById('emp-detail').value.trim();
    const detail = rawDetail || 'Solicitud de propuesta técnico-económica';
    const phone = document.getElementById('emp-phone').value.trim();
    const replyEmail = document.getElementById('emp-email').value.trim();
    if (!company || !senderName || !replyEmail) return;

    const submitBtn = document.getElementById('emp-submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = isEnglish() ? 'Sending...' : 'Enviando...';

    const code = generateCode(state.empPrefix || 'ESG');
    const formattedPhone = phone ? (phone.startsWith('+') ? phone : `+51 ${phone}`) : '';
    const payload = {
      code,
      portal: 'empresas',
      service: state.empService,
      organization: company,
      senderName,
      detail,
      contact: formattedPhone || replyEmail,
      replyEmail,
      honeypot: honey ? honey.value : ''
    };

    state.empLastSummary = [
      `Código de solicitud: ${code}`,
      `Servicio: ${state.empService}`,
      `Organización: ${company}`,
      `Responsable: ${senderName}`,
      `Correo: ${replyEmail}`,
      formattedPhone ? `Teléfono: ${formattedPhone}` : null,
      rawDetail ? `Mensaje: ${rawDetail}` : null
    ].filter(Boolean).join('\n');

    document.getElementById('emp-res-code').textContent = code;
    document.getElementById('emp-res-service').textContent = state.empService;
    document.getElementById('emp-res-company').textContent = rawDetail ? `${company} — ${senderName} (${rawDetail})` : `${company} — ${senderName}`;

    document.getElementById('emp-mailto').href = window.ColanBackend.buildMailtoUrl(payload);

    document.getElementById('emp-step-2').classList.add('hidden');
    document.getElementById('emp-step-3').classList.remove('hidden');

    const dispatchText = document.getElementById('emp-dispatch-text');
    dispatchText.textContent = isEnglish() ? 'Sending...' : 'Enviando...';

    try {
      window.ColanBackend.trackEvent('generate_lead', { portal: 'empresas', service: state.empService });
      const result = await window.ColanBackend.dispatchLead(payload);
      dispatchText.textContent = result.message;
      document.getElementById('emp-mailto').href = result.mailtoUrl;

      const ghBtn = document.getElementById('emp-gh-issue');
      if (result.githubIssueUrl) {
        ghBtn.href = result.githubIssueUrl;
        ghBtn.classList.remove('hidden');
      } else {
        ghBtn.classList.add('hidden');
      }
    } catch (_) {
      dispatchText.textContent = 'Mensaje enviado';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `${isEnglish() ? 'Request Proposal' : 'Solicitar Propuesta'} <span aria-hidden="true">→</span>`;
    }
  };

  window.resetEmpForm = function () {
    document.getElementById('emp-step-2').reset();
    document.getElementById('emp-step-3').classList.add('hidden');
    document.getElementById('emp-step-2').classList.remove('hidden');
    syncEmpSwitchTabs(state.empPrefix || 'ESG');
  };

  // ---------------- FORMULARIO DIRECTO GOBIERNO (1 PANTALLA) ----------------
  window.switchGobServiceInline = function (serviceName, key) {
    state.gobService = serviceName;
    state.gobKey = key || detectGobKey(serviceName);
    syncGobSwitchTabs(state.gobKey);
  };

  window.selectGobService = function (serviceName) {
    window.switchGobServiceInline(serviceName, detectGobKey(serviceName));
    document.getElementById('gob-step-2').classList.remove('hidden');
    document.getElementById('gob-step-3').classList.add('hidden');
    setTimeout(() => document.getElementById('gob-entity').focus(), 120);
  };

  window.submitGobForm = async function (event) {
    event.preventDefault();
    const honey = document.getElementById('gob-honey');
    if (honey && honey.value) return;

    const entity = document.getElementById('gob-entity').value.trim();
    const senderName = document.getElementById('gob-sender').value.trim();
    const rawDetail = document.getElementById('gob-detail').value.trim();
    const detail = rawDetail || 'Solicitud de carpeta legal EO-RS';
    const contact = document.getElementById('gob-contact').value.trim();
    if (!entity || !senderName || !contact) return;

    const submitBtn = document.getElementById('gob-submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = isEnglish() ? 'Sending...' : 'Enviando...';

    const code = generateCode('OCP');
    const isEmail = contact.includes('@');
    const payload = {
      code,
      portal: 'gobierno',
      service: state.gobService,
      organization: entity,
      senderName,
      detail,
      contact,
      replyEmail: isEmail ? contact : '',
      honeypot: honey ? honey.value : ''
    };

    state.gobLastSummary = [
      `Código OCP: ${code}`,
      `Modalidad: ${state.gobService}`,
      `Entidad: ${entity}`,
      `Responsable: ${senderName}`,
      rawDetail ? `Detalle: ${rawDetail}` : null,
      `Contacto: ${contact}`
    ].filter(Boolean).join('\n');

    document.getElementById('gob-res-code').textContent = code;
    document.getElementById('gob-res-service').textContent = state.gobService;
    document.getElementById('gob-res-entity').textContent = rawDetail ? `${entity} — ${senderName} (${rawDetail})` : `${entity} — ${senderName}`;

    document.getElementById('gob-mailto').href = window.ColanBackend.buildMailtoUrl(payload);

    document.getElementById('gob-step-2').classList.add('hidden');
    document.getElementById('gob-step-3').classList.remove('hidden');

    const dispatchText = document.getElementById('gob-dispatch-text');
    dispatchText.textContent = isEnglish() ? 'Sending...' : 'Enviando...';

    try {
      window.ColanBackend.trackEvent('generate_lead', { portal: 'gobierno', service: state.gobService });
      const result = await window.ColanBackend.dispatchLead(payload);
      dispatchText.textContent = result.message;
      document.getElementById('gob-mailto').href = result.mailtoUrl;

      const ghBtn = document.getElementById('gob-gh-issue');
      if (result.githubIssueUrl) {
        ghBtn.href = result.githubIssueUrl;
        ghBtn.classList.remove('hidden');
      } else {
        ghBtn.classList.add('hidden');
      }
    } catch (_) {
      dispatchText.textContent = 'Mensaje enviado';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `${isEnglish() ? 'Request EO-RS Folder' : 'Solicitar Carpeta EO-RS'} <span aria-hidden="true">→</span>`;
    }
  };

  window.resetGobForm = function () {
    document.getElementById('gob-step-2').reset();
    document.getElementById('gob-step-3').classList.add('hidden');
    document.getElementById('gob-step-2').classList.remove('hidden');
    syncGobSwitchTabs(state.gobKey || 'vehiculos');
  };

  window.copyOrderSummary = function (type) {
    const text = type === 'emp' ? state.empLastSummary : state.gobLastSummary;
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('Copiado al portapapeles'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Copiado al portapapeles');
    }
  };

  // ---------------- REVEAL ON SCROLL ----------------
  function initRevealObserver() {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px 80px 0px' }
    );
    els.forEach((el) => observer.observe(el));
  }

  // ---------------- BOOTSTRAP ----------------
  async function bootstrap() {
    initHeaderScroll();
    initRevealObserver();
    initHeroVideoAutoplay();
    syncHeroVideos();

    const { config } = await window.ColanBackend.init();

    // Configure simulator bounds from config.json
    const slider = document.getElementById('esg-budget-slider');
    if (slider && config.simulator) {
      slider.min = config.simulator.minBudget;
      slider.max = config.simulator.maxBudget;
      slider.step = config.simulator.stepBudget;
      slider.value = config.simulator.defaultBudget;
      window.updateEsgSimulator(config.simulator.defaultBudget);
    }

    // Check URL deep-link ?portal=gobierno
    const params = new URLSearchParams(window.location.search);
    if (params.get('portal') === 'gobierno') {
      window.switchPortal('gobierno');
    }

    // Sincronizar textos dinámicos con el idioma inicial (ES / EN)
    const syncDynamicLanguage = () => {
      updateHeroEyebrow();
      window.selectSectorTab(state.activeSector);
      window.selectGovTab(state.activeGovModality);
      syncEmpSwitchTabs(state.empPrefix || 'ESG');
      syncGobSwitchTabs(state.gobKey || 'vehiculos');
      const vBtn = document.getElementById('video-toggle-btn');
      if (vBtn) {
        vBtn.textContent = state.videoPaused
          ? (isEnglish() ? '[ Play video ]' : '[ Reproducir video ]')
          : (isEnglish() ? '[ Pause video ]' : '[ Pausar video ]');
      }
    };
    syncDynamicLanguage();
    window.addEventListener('colan:langchange', syncDynamicLanguage);
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
