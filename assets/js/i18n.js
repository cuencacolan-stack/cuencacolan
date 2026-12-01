/**
 * Sistema Bilingüe Nativo ES / EN — Cuenca Colán E.I.R.L. (EO-RS-00208-2021-MINAM)
 * - Guarda preferencia en localStorage y soporta ?lang=en en la URL.
 * - Traduce instantáneamente tanto index.html como mesa-de-partes.html y los módulos JS.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'colan_lang';
  let currentLang = 'es';

  const EN_TEXT = {
    // Header & Global
    'nav.empresas': 'Corporate',
    'nav.gobierno': 'Government',
    'nav.mesapartes': 'Filing Desk',
    'hero.location': 'Amazonas, Peru · Nationwide Coverage',
    'hero.video.pause': '[ Pause video ]',
    'hero.video.play': '[ Play video ]',
    'hero.eyebrow.emp': 'MINAM Authorized Waste Operator (EO-RS) · Environmental Management & Valorization',
    'hero.eyebrow.gob': 'MINAM Authorized EO-RS · Directive No. 0006-2021-EF/54.01 (DGA–MEF)',

    // Hero Empresas (Block 01)
    'hero.emp.h1': 'Scrap metal recycling and ESG projects <span class="font-editorial text-accent-light font-normal">deductible from Corporate Income Tax</span> with MINAM backing.',
    'hero.emp.desc': 'We execute turnkey environmental campaigns in the Amazon via Service Order: we handle all field operations and your company receives audit-ready tax and environmental documentation.',
    'hero.cta.proposal': 'Request Proposal',
    'hero.cta.mdp': 'Filing Desk',

    // Hero Gobierno
    'hero.gob.h1': 'Acquisition of state scrap and vehicles with <span class="font-editorial text-accent-light font-normal">upfront payment</span> and MINAM backing.',
    'hero.gob.desc': 'Authorized <strong class="text-white font-semibold">EO-RS MINAM (L.D. No. 1278)</strong> bidder for public and restricted auctions under <strong class="text-white font-semibold">Directive No. 0006-2021-EF/54.01</strong>: we buy and remove vehicles, machinery, and metal scrap with <strong class="text-white font-semibold">100% upfront payment</strong> to the State / CUT account; we also perform <strong class="text-white font-semibold">no-cost WEEE / IT equipment donation removal (no payment)</strong> under <strong class="text-white font-semibold">Directive No. 001-2020-EF/54.01</strong> for <strong class="text-white font-semibold">OCP & OCI</strong>.',

    // Gobierno 3-Step Band
    'steps.gob.1.t': '01 / EO-RS ACCREDITATION IN 24 H',
    'steps.gob.1.d': 'We deliver our active MINAM EO-RS Registry and complete legal bidder dossier aligned with DGA–MEF regulations.',
    'steps.gob.2.t': '02 / UPFRONT PAYMENT (SCRAP) · DONATION (WEEE)',
    'steps.gob.2.d': 'For vehicle and ferrous scrap auctions, we transfer 100% upfront to the CUT account. WEEE assets are received at no cost (donation), per law.',
    'steps.gob.3.t': '03 / OCI-READY DOCUMENTARY CLOSURE',
    'steps.gob.3.d': 'Dismantling with SCTR-insured personnel, EO-RS waybills, Handover Minutes, and Valorization / WEEE Schedule 05 Certificate.',

    // Block 02 Social Proof
    'seal.badge': 'Official EO-RS Seal',
    'seal.desc.gob': 'MINAM-authorized bidder EO-RS-00208-2021-MINAM compliant with DGA–MEF Directives for OCP & OCI.',
    'proof.since': 'Operating since 2021',
    'proof.1.k': 'Indefinite MINAM Registry',
    'proof.1.v': '<strong class="font-semibold">EO-RS-00208-2021-MINAM/VMGA/DGRS</strong> · Operating in Amazonas since 2021.',
    'proof.2.k': 'Steel-Mill Valorization',
    'proof.2.v': 'Calibrated weighbridge tickets from <strong class="font-semibold">Corporación Aceros Arequipa S.A.</strong>',
    'proof.3.k': 'Biosecurity & Sanitation',
    'proof.3.v': 'Authorized vehicle disinfection via <strong class="font-semibold">SENASA · Perú Sano SRL</strong>.',
    'proof.4.k': '24/7 Northern Peru Coverage',
    'proof.4.v': 'Operations along the Fernando Belaúnde Terry corridor and nationwide reach.',

    // Block 03 The Problem
    'prob.eyebrow': 'The problem',
    'prob.h2': 'Meeting ESG goals in the Amazon should not be an <span class="font-editorial font-normal text-accent">administrative or tax headache.</span>',
    'prob.1.t': 'Reports that are hard to audit',
    'prob.1.d': 'Many environmental programs deliver nice photos, but lack verifiable weighbridge tickets or backing for your SMV Annual Report or Peru Carbon Footprint.',
    'prob.2.t': 'Fear of SUNAT tax disallowances',
    'prob.2.d': 'Donations carry legal caps and long paperwork; companies need a clean commercial expense that is 100% deductible from Corporate Income Tax.',
    'prob.3.t': 'Zero formal field operators',
    'prob.3.d': 'Coordinating collection, SCTR-insured crews, electronic waybills, and steel-mill recycling in Amazonas consumes hours your team does not have.',

    // Block 04A Benefits
    'ben.eyebrow': 'The solution',
    'ben.h2': 'Verifiable <span class="font-editorial font-normal text-accent">benefits</span> for Finance, Legal, and Sustainability.',
    'ben.1.k': 'Deductible from Corporate Income Tax',
    'ben.1.v': 'Formal environmental service invoice (Art. 37 LIR) and full VAT (IGV) credit recovery, without donation caps.',
    'ben.2.k': '100% Traceable for OEFA & SIGERSOL',
    'ben.2.v': 'Electronic Waybills (GRE), GPS photo evidence, avoided t CO₂e calculation, and official Corporación Aceros Arequipa S.A. weighbridge ticket.',
    'ben.3.k': 'Signed by an Environmental Engineer',
    'ben.3.v': 'EO-RS Valorization Certificate or authorized sanitary landfill Disposal Certificate ready for SMV, SBS, and IFRS S1–S2 audits.',

    // Block 04B ESG Simulator
    'sim.eyebrow': 'ESG Impact & SUNAT Tax Shield Simulator',
    'sim.h2': 'Project your impact and <span class="font-editorial font-normal text-accent-light">tax savings</span> in real time.',
    'sim.label': 'ESG Campaign Investment (Service Order)',
    'sim.min': 'S/ 4,500 · Pilot',
    'sim.mid': 'S/ 24,000 · Quarterly',
    'sim.max': 'S/ 45,000 · Annual Corporate',
    'sim.m1.t': 'Valorized Metal Waste',
    'sim.m1.d': 'Backed by calibrated weighbridge tickets from Corporación Aceros Arequipa S.A.',
    'sim.m2.t': 'Avoided GHG Emissions',
    'sim.m2.d': 'Estimated using steel-recycling factor aligned with Peru Carbon Footprint (MINAM).',
    'sim.m3.t': 'SUNAT Tax Shield (29.5%)',
    'sim.m3.d': 'Corporate Income Tax deduction (Art. 37 LIR) plus VAT (IGV) credit.',
    'sim.note': 'Technical estimate based on Peru\'s standard 29.5% Third-Category Corporate Income Tax rate under a formal EO-RS Service Order.',
    'sim.cta': 'Request Proposal for this Scope',

    // Block 04C Industry Focus
    'sec.eyebrow': 'Industry Focus',
    'sec.h2': 'Programs engineered for your industry\'s <span class="font-editorial font-normal text-accent">regulatory</span> framework.',
    'sec.t1': 'Banks, Credit Unions & Finance',
    'sec.t2': 'Insurers & Loss Adjusters',
    'sec.t3': 'Retail, Telecom & B Corps',
    'sec.t4': 'Contractors, Sludge & Catering',
    'sec.deliv.label': 'Technical documentation included in the Service Order',
    'tbl.cta': 'Request Proposal',

    // Block 05 How It Works
    'how.eyebrow': 'How it works',
    'how.h2': 'Three steps and <span class="font-editorial font-normal text-accent">we handle</span> the rest.',
    'how.1.t': 'Approve the scope (15 min)',
    'how.1.d': 'Choose your package in the simulator or send your request, issue the Service Order, and share your brand guidelines.',
    'how.2.t': 'We execute 100% in the field',
    'how.2.d': 'We coordinate in Amazonas with SCTR-insured crews, SENASA disinfection, MINAM EO-RS fleet with electronic waybills (GRE), and calibrated weighing at Corporación Aceros Arequipa S.A.',
    'how.3.t': 'Receive your audit-ready dossier',
    'how.3.d': 'We deliver your deductible commercial invoice, EO-RS Valorization Certificate signed by an Environmental Engineer, weighbridge tickets, and audiovisual report with t CO₂e calculation.',

    // Block 06 FAQ
    'faq.eyebrow': 'Frequently asked questions',
    'faq.h2': 'Direct answers for <span class="font-editorial font-normal text-accent">Finance, Legal</span> & Procurement.',
    'faq.1.q': 'Why is it 100% deductible before SUNAT without donation caps?',
    'faq.1.a': 'Because you contract a formal environmental management and valorization service through a Service Order and commercial invoice (Art. 37 of Peru\'s Income Tax Law), allowing full expense deduction and VAT (IGV) credit recovery.',
    'faq.2.q': 'How do we verify that the scrap metal actually reached industrial recycling?',
    'faq.2.a': 'Every campaign includes Electronic Waybills (GRE), GPS-tagged photographic evidence, and the official calibrated weighbridge ticket from Corporación Aceros Arequipa S.A.',
    'faq.3.q': 'What is the minimum budget to start a pilot project?',
    'faq.3.a': 'You can start with a S/ 4,500 pilot to validate the process, documentation, and reporting before scaling to a quarterly or annual plan.',
    'faq.4.q': 'Are deliverables valid for SMV, SBS, IFRS S1–S2, or Peru Carbon Footprint reports?',
    'faq.4.a': 'Yes; the EO-RS Valorization Certificate signed by a licensed Environmental Engineer includes avoided GHG emissions (t CO₂e) calculated with a steel-recycling factor compatible with ESG audits.',
    'faq.5.q': 'Do you also handle other waste streams or emergencies in Amazonas?',
    'faq.5.a': 'Yes—besides scrap-metal ESG campaigns, we handle 24/7 highway salvage along the Belaúnde Terry corridor, used cooking oil (UCO) collection, non-hazardous sludge, and public asset auctions (Government tab).',

    // Gobierno Section 01
    'gob.s1.eyebrow': '01 — Technical-Legal Backing for Public Entities',
    'gob.s1.h2': 'Public asset disposal with <span class="font-editorial font-normal text-accent">upfront payment</span> and OCI closure.',
    'gob.s1.desc': 'MINAM-authorized EO-RS bidder providing Public Asset Control Offices (OCP) with upfront bank transfer to the state account, safe dismantling with SCTR-insured crews, and full closure dossiers under DGA–MEF directives.',
    'gob.s1.c1.t': 'State Movable Asset Disposal (DGA–MEF)',
    'gob.s1.c2.t': 'MINAM Authorized EO-RS Registry',
    'gob.s1.c3.t': 'WEEE Donation & Removal (No Payment)',
    'gob.s1.c4.t': 'Safety in Public Warehouses & Yards',
    'gob.s1.c4.v': 'SCTR (Health & Pension) + Full PPE',
    'gob.s1.ent.eyebrow': 'OCP / Procurement Office',
    'gob.s1.ent.h3': 'What your entity handles',
    'gob.s1.ent.l1': 'Invite us or share the public auction terms or asset decommissioning resolution.',
    'gob.s1.ent.l2': 'For vehicle and scrap auctions, verify full upfront payment into the CUT account (WEEE is transferred as a no-cost donation).',
    'gob.s1.ent.l3': 'File our Handover Minutes and EO-RS Certificate in your OCI audit dossier.',
    'gob.s1.ops.eyebrow': 'Cuenca Colán · Authorized EO-RS Bidder',
    'gob.s1.ops.h3': 'What we execute on site',
    'gob.s1.ops.l1': 'Delivery of our complete EO-RS legal bidder folder within 24 hours.',
    'gob.s1.ops.l2': 'Dismantling, torch-cutting, loading, and rigging with SCTR-insured personnel.',
    'gob.s1.ops.l3': 'Transport in MINAM-registered EO-RS fleet, waybills, and Valorization / Final Disposal Certificates.',

    // Gobierno Section 02
    'gob.s2.eyebrow': '02 — Public Asset Disposal Modalities',
    'gob.s2.h2': 'Select the decommissioned <span class="font-editorial font-normal text-accent">asset</span> type at your entity.',
    'gob.t1': 'Vehicles & Heavy Machinery',
    'gob.t2': 'Ferrous Scrap & Metal Structures',
    'gob.t3': 'WEEE / E-Waste (No-Cost Donation)',
    'gob.t4': 'Dismantling & Yard Clearance',
    'gob.deliv.label': 'Documentary guarantees for your OCP / OCI file',

    // Intake Section (Empresas & Gobierno — 1-Screen Direct)
    'int.emp.eyebrow': 'Direct Contact · Corporate',
    'int.emp.h2': 'Request your proposal in <span class="font-editorial font-normal text-accent">20 seconds.</span>',
    'int.emp.desc': 'Select your service and leave your details. We reply within 24 business hours.',
    'int.emp.meta1': 'EMAIL:',
    'int.emp.meta2': 'RESPONSE:',
    'int.sla': '< 24 BUSINESS HOURS',
    'int.choose.service': 'Service *',
    'int.emp.sw1': 'Amazon ESG',
    'int.emp.sw2': '24/7 Salvage',
    'int.emp.sw3': 'Sludge',
    'int.emp.sw4': 'Used Oil UCO',
    'int.lbl.company': 'Company *',
    'int.ph.company': 'Company name',
    'int.lbl.sender': 'Responsible Person *',
    'int.ph.sender': 'Full name and role',
    'int.lbl.phone': 'Phone / WhatsApp (optional)',
    'int.lbl.detail': 'Message (optional)',
    'int.ph.detail': 'E.g. city, volume, or target date',
    'int.lbl.email': 'Corporate Email *',
    'int.ph.email': 'email@company.com',
    'int.emp.submit': 'Request Proposal',
    'int.emp.s3.eyebrow': 'Request Registered',
    'int.emp.s3.h3': 'We received your proposal request',
    'int.emp.s3.desc': 'Our Environmental Engineering team will send our technical-economic proposal and EO-RS dossier to your contact.',
    'int.emp.s3.k1': 'Requested service',
    'int.emp.s3.k2': 'Organization & Scope',
    'int.emp.s3.mail': 'Send Request via Email',
    'int.copy': 'Copy Summary',
    'int.new': 'New request',

    'int.gob.eyebrow': 'Asset Control · OCP',
    'int.gob.h2': 'Request our <span class="font-editorial font-normal text-accent">EO-RS</span> folder.',
    'int.gob.desc': 'We send our Tax ID, active MINAM Registry, and bidder sheet to your OCP office within 24 h.',
    'int.gob.meta1': 'OCP DESK:',
    'int.gob.meta2': 'MANAGEMENT:',
    'int.gob.choose': 'Modality *',
    'int.gob.sw1': 'Vehicles',
    'int.gob.sw2': 'Scrap Metal',
    'int.gob.sw3': 'WEEE (free)',
    'int.gob.sw4': 'EO-RS Folder',
    'int.gob.lbl.entity': 'Public Entity *',
    'int.gob.ph.entity': 'Entity name & OCP office',
    'int.gob.lbl.sender': 'Responsible Officer *',
    'int.gob.ph.sender': 'Full name and role',
    'int.gob.lbl.contact': 'Email or Phone *',
    'int.gob.ph.contact': 'Institutional email or phone',
    'int.gob.lbl.detail': 'Details (optional)',
    'int.gob.ph.detail': 'Region, resolution or tonnage',
    'int.gob.submit': 'Request EO-RS Folder',
    'int.gob.s3.eyebrow': 'OCP Request Registered',
    'int.gob.s3.h3': 'We received your institutional request',
    'int.gob.s3.desc': 'We will send our EO-RS legal bidder folder and proposal to your Asset Control Office (OCP).',
    'int.gob.s3.k1': 'Requested modality',
    'int.gob.s3.k2': 'Entity & Details',
    'int.gob.s3.mail': 'Send Terms via Email',

    'aaq.band.eyebrow': 'Authorized Steel-Mill Destination',
    'aaq.band.desc': 'Full traceability of decommissioned ferrous scrap and state vehicles on calibrated mill weighbridges.',

    // Footer
    'ft.loc': 'Amazonas — Peru · Northern Operations & Nationwide Coverage',
    'ft.emails': 'Official Emails',
    'ft.alliance': 'Verified Steel-Mill Valorization',
    'ft.partners': 'Verifiable alliances: Corporación Aceros Arequipa S.A. · SENASA (Perú Sano SRL)',
    'ft.l1': 'Corporate Portal',
    'ft.l2': 'Government Portal (OCP)',
    'ft.l3': 'Filing Desk ↗',
    'ft.l4': 'Complaints & Claims ↗',
    'ft.l5': 'Request Proposal',
    'ft.copy': '© 2026 Cuenca Colán E.I.R.L. All rights reserved.',
    'ft.arch': 'Circular Economy & Integrated Solid Waste Management · L.D. No. 1278',

    // Mesa de Partes Portal
    'mdp.sub': 'EO-RS-00208-2021-MINAM · DIGITAL FILING DESK',
    'mdp.banner.eyebrow': 'Official Document Filing & User Care Channel',
    'mdp.banner.h1': 'Digital <span class="font-editorial font-normal text-accent-light">Filing Desk</span> & Complaints / Claims.',
    'mdp.banner.desc': 'Official reception of formal letters, public auction invitations, asset decommissioning resolutions, WEEE donations, service orders, complaints, and claims with attachments up to <strong class="text-white">25 MB</strong> and instant digital receipt.',
    'mdp.banner.m1': 'DIGITAL FILING: <strong class="text-white">24/7</strong>',
    'mdp.banner.m2': 'HOURS: <strong class="text-white">MON–FRI · 08:00 – 18:00 PET</strong>',
    'mdp.banner.m3': 'MAX ATTACHMENT SIZE: <strong class="text-accent-light">25 MB</strong>',
    'mdp.tab.1': '01 · Document Filing',
    'mdp.tab.2': '02 · Complaints & Claims',
    'mdp.dest': 'Official destination: <strong class="text-ink" data-mail-text="mesadepartes"></strong>',
    'mdp.side1.eyebrow': 'Filing Desk',
    'mdp.side1.h2': 'Document intake',
    'mdp.side1.desc': 'Generates instant receipt (<span class="font-mono-code text-xs text-ink font-semibold">MDP-2026-XXXX</span>) with SHA-256 fingerprint.',
    'mdp.side2.eyebrow': 'Law No. 29571',
    'mdp.side2.h2': 'Complaints & Claims',
    'mdp.side2.desc': 'Formal response deadline: <strong class="text-ink">15 business days</strong>.',
    'mdp.tr.doctype': 'Document *',
    'mdp.tr.org': 'Entity / Company *',
    'mdp.tr.org.ph': 'Company or entity name',
    'mdp.tr.sender': 'Responsible *',
    'mdp.tr.sender.ph': 'Full name',
    'mdp.tr.docid': 'RUC / DNI *',
    'mdp.tr.docid.ph': 'ID number',
    'mdp.tr.email': 'Email *',
    'mdp.tr.email.ph': 'email@entity.com',
    'mdp.tr.phone': 'Phone *',
    'mdp.tr.subject': 'Subject *',
    'mdp.tr.subject.ph': 'Letter number or short subject',
    'mdp.tr.file.name': 'Attach file (PDF, Office, image or ZIP · max 25 MB)',
    'mdp.tr.file.meta': 'Optional · Automatic SHA-256 verification',
    'mdp.browse': 'Browse',
    'mdp.tr.link.toggle': '+ Paste Drive / OneDrive link (optional)',
    'mdp.tr.submit': 'Submit Document',
    'mdp.rc.type': 'Type *',
    'mdp.rc.org': 'Name / Company *',
    'mdp.rc.org.ph': 'Individual or company',
    'mdp.rc.docid': 'DNI / RUC *',
    'mdp.rc.docid.ph': 'Document number',
    'mdp.rc.email': 'Email *',
    'mdp.rc.email.ph': 'email@example.com',
    'mdp.rc.ref': 'Service or location *',
    'mdp.rc.ref.ph': 'Service, order or location',
    'mdp.rc.detail': 'What happened *',
    'mdp.rc.detail.ph': 'Briefly describe the facts',
    'mdp.rc.request': 'Expected resolution *',
    'mdp.rc.request.ph': 'Action or expected response',
    'mdp.rc.file.name': 'Attach evidence (optional · max 25 MB)',
    'mdp.rc.file.meta': 'PDF, JPG, PNG, DOCX or ZIP',
    'mdp.rc.submit': 'Submit Complaint / Claim',
    'mdp.cargo.mail': 'Send / Attach via Email',
    'mdp.cargo.print': 'Print / Save PDF',
    'mdp.cargo.copy': 'Copy Receipt',
    'mdp.cargo.new': 'New submission',
    'mdp.ft.note': 'Digital Filing Desk · Attachments up to 25 MB'
  };

  function getInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = params.get('lang');
      if (urlLang === 'en' || urlLang === 'es') {
        localStorage.setItem(STORAGE_KEY, urlLang);
        return urlLang;
      }
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'es') return saved;
    } catch (_) {}
    return 'es';
  }

  function applyTranslations(lang) {
    currentLang = lang === 'en' ? 'en' : 'es';
    document.documentElement.lang = currentLang;

    // Update switch buttons
    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-lang-btn') === currentLang));
    });

    // Update [data-i18n] text nodes
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (el.dataset.origText === undefined) el.dataset.origText = el.textContent;
      el.textContent = currentLang === 'en' && EN_TEXT[key] ? EN_TEXT[key] : el.dataset.origText;
    });

    // Update [data-i18n-html] rich nodes
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (el.dataset.origHtml === undefined) el.dataset.origHtml = el.innerHTML;
      el.innerHTML = currentLang === 'en' && EN_TEXT[key] ? EN_TEXT[key] : el.dataset.origHtml;
    });

    // Update [data-i18n-placeholder] inputs/textareas
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (el.dataset.origPh === undefined) el.dataset.origPh = el.placeholder;
      el.placeholder = currentLang === 'en' && EN_TEXT[key] ? EN_TEXT[key] : el.dataset.origPh;
    });

    // Keep Mesa de Partes links synced with current language
    document.querySelectorAll('a[href^="./mesa-de-partes.html"]').forEach((link) => {
      const base = link.getAttribute('href').split('#')[0];
      const [path, qs] = base.split('?');
      const params = new URLSearchParams(qs || '');
      if (currentLang === 'en') params.set('lang', 'en');
      else params.delete('lang');
      const query = params.toString();
      link.setAttribute('href', query ? `${path}?${query}` : path);
    });

    try {
      localStorage.setItem(STORAGE_KEY, currentLang);
    } catch (_) {}

    window.dispatchEvent(new CustomEvent('colan:langchange', { detail: { lang: currentLang } }));
  }

  global.setLanguage = function (lang) {
    applyTranslations(lang);
  };

  global.ColanI18n = Object.freeze({
    getLang: () => currentLang,
    t: (key, fallbackEs) => (currentLang === 'en' && EN_TEXT[key] ? EN_TEXT[key] : fallbackEs),
    setLang: applyTranslations
  });

  document.addEventListener('DOMContentLoaded', () => {
    applyTranslations(getInitialLang());
  });
})(window);
