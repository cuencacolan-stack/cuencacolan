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
    'hero.location': 'Amazonas, Peru · Nationwide Coverage',

    // Hero Empresas (Block 01)
    'hero.emp.h1': 'Scrap metal recycling and ESG projects <span class="font-editorial text-accent-light font-normal">deductible from Corporate Income Tax</span> with MINAM backing.',
    'hero.emp.desc': 'We execute turnkey environmental campaigns in the Amazon via Service Order: we handle all field operations and your company receives audit-ready tax and environmental documentation.',
    'hero.cta.proposal': 'Request Proposal',
    'hero.cta.mdp': 'Filing Desk',

    // Hero Gobierno (Block 01)
    'hero.gob.h1': 'Acquisition of state scrap and vehicles with <span class="font-editorial text-accent-light font-normal">upfront payment</span> and MINAM backing.',
    'hero.gob.desc': 'MINAM-authorized EO-RS bidder for public and restricted auctions (100% upfront payment to the CUT account) and formal WEEE no-cost donation removal, with audit-ready files for Asset Control (OCP) and OCI.',
    'hero.cta.folder': 'Request EO-RS Folder',

    // Block 02 Social Proof
    'seal.badge': 'Official EO-RS Seal',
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

    // Gobierno Block 02 Social Proof
    'gob.proof.since': 'DGA–MEF Compliant',
    'gob.proof.1.k': 'MINAM Authoritative Registry',
    'gob.proof.1.v': '<strong class="font-semibold">EO-RS-00208-2021-MINAM/VMGA/DGRS</strong> (indefinite validity).',
    'gob.proof.2.k': 'DGA–MEF Framework',
    'gob.proof.2.v': 'Aligned with Directives <strong class="font-semibold">0006-2021-EF/54.01</strong> (Auction) and <strong class="font-semibold">001-2020-EF/54.01</strong> (WEEE).',
    'gob.proof.3.k': 'Authorized Steel-Mill Destination',
    'gob.proof.3.v': 'Calibrated weighbridge and valorization at <strong class="font-semibold">Corporación Aceros Arequipa S.A.</strong>',
    'gob.proof.4.k': 'Safety & Depot Sanitation',
    'gob.proof.4.v': 'Crew with <strong class="font-semibold">SCTR (Health & Pension)</strong> + SENASA-authorized disinfection (<strong class="font-semibold">Perú Sano SRL</strong>).',

    // Gobierno Block 03 The Problem
    'gob.prob.eyebrow': 'The problem',
    'gob.prob.h2': 'Decommissioned assets should not paralyze your warehouses or expose you to <span class="font-editorial font-normal text-accent">OCI observations.</span>',
    'gob.prob.1.t': 'Saturated depots and sanitary risks',
    'gob.prob.1.d': 'Unused vehicles, machinery, and scrap sitting for years occupy usable space and create custody costs and pest hazards.',
    'gob.prob.2.t': 'Informal bidders without legal backing',
    'gob.prob.2.d': 'Unregistered scrap buyers without MINAM permits or SCTR insurance expose officers to warehouse accidents and untraceable diversion.',
    'gob.prob.3.t': 'Incomplete audit files for OCI',
    'gob.prob.3.d': 'Missing electronic waybills, handover minutes, or valorization certificates prevent formally closing the disposal act.',

    // Gobierno Block 04 Disposal Modalities
    'gob.s2.eyebrow': 'Public Asset Disposal Modalities',
    'gob.s2.h2': 'Select the decommissioned <span class="font-editorial font-normal text-accent">asset</span> type at your entity.',
    'gob.tag.subasta': 'Auction · 100% Upfront CUT Payment',
    'gob.tag.raee': 'No-Cost Donation · Dir. 001-2020-EF/54.01',
    'gob.tag.ops': 'SCTR Crew + SENASA Sanitation',
    'gob.t1': 'Vehicles & Heavy Machinery',
    'gob.t2': 'Ferrous Scrap & Metal Structures',
    'gob.t3': 'WEEE / E-Waste (No-Cost Donation)',
    'gob.t4': 'Dismantling & Yard Clearance',
    'gob.deliv.label': 'Documentary guarantees for your OCP / OCI file',

    // Gobierno Block 05 How It Works
    'gob.how.eyebrow': 'How it works',
    'gob.how.h2': 'Three steps, <span class="font-editorial font-normal text-accent">zero burden</span> for your OCP office.',
    'gob.how.1.t': 'Receive our EO-RS Folder (in < 24 h)',
    'gob.how.1.d': 'Send us your invitation, auction terms, or decommissioning resolution and we deliver our Tax ID, active MINAM Registry, and bidder credentials.',
    'gob.how.2.t': 'Upfront payment & safe field removal',
    'gob.how.2.d': 'In auctions we transfer 100% upfront to the CUT account prior to removal (WEEE via no-cost Management System donation). We execute torch-cutting, rigging, and loading with SCTR-insured crews and EO-RS trucks.',
    'gob.how.3.t': 'OCI-ready documentary closure',
    'gob.how.3.d': 'We deliver payment proof, Electronic Waybills (GRE), Handover Minutes, and our EO-RS Valorization or WEEE Schedule 05 Certificate.',

    // Gobierno Block 06 FAQ
    'gob.faq.eyebrow': 'Frequently asked questions · OCP',
    'gob.faq.h2': 'Regulatory answers for <span class="font-editorial font-normal text-accent">Asset Control</span> & OCI.',
    'gob.faq.1.q': 'Is payment for vehicles or scrap metal made before removing the assets?',
    'gob.faq.1.a': 'Yes. In every public or restricted auction (Directive No. 0006-2021-EF/54.01) we transfer 100% upfront to the Treasury Single Account (CUT) or institutional account before removal.',
    'gob.faq.2.q': 'Why is there no payment for IT equipment and WEEE removal?',
    'gob.faq.2.a': 'Because Directive No. 001-2020-EF/54.01 stipulates that WEEE assets are disposed of exclusively via no-cost donation to an authorized WEEE Management System, which designates an authorized EO-RS operator (MINAM Schedule 05) for collection and valorization—not commercial sale.',
    'gob.faq.3.q': 'What documents are included in the EO-RS Bidder Folder sent within 24 hours?',
    'gob.faq.3.a': 'Active Tax ID (Ficha RUC), indefinite MINAM Authoritative Registry EO-RS-00208-2021-MINAM/VMGA/DGRS, power of attorney certificate, authorized fleet list, and active SCTR insurance policy.',
    'gob.faq.4.q': 'Do you serve entities in remote provinces of Amazonas, northern Peru, or nationwide?',
    'gob.faq.4.a': 'Yes. We operate with our own fleet and torch-cutting crew across all of Amazonas, the Fernando Belaúnde Terry corridor, and nationwide depending on lot volume.',
    'gob.faq.5.q': 'Who assumes accident liability during dismantling inside the state warehouse?',
    'gob.faq.5.a': 'Cuenca Colán E.I.R.L. All personnel enter with active SCTR (Health & Pension), full PPE, and technical supervision to protect the public entity from any workplace liability.',

    // Intake Section (Empresas & Gobierno — 1-Screen Direct)
    'int.emp.eyebrow': 'Direct Contact · Corporate',
    'int.emp.h2': 'Request your proposal in <span class="font-editorial font-normal text-accent">20 seconds.</span>',
    'int.emp.desc': 'Select your service and leave your details. We reply within 24 business hours.',
    'int.emp.meta1': 'CHANNEL:',
    'int.secure.emp': 'Environmental Engineering · Protected',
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
    'int.gob.meta1': 'OCP CHANNEL:',
    'int.secure.gob': 'Filing Desk · Protected',
    'int.gob.meta2': 'RESPONSE:',
    'int.gob.mdp': 'Attach official letters or decommissioning resolutions (up to 25 MB) ↗',
    'int.gob.choose': 'Modality *',
    'int.gob.sw1': 'Vehicles',
    'int.gob.sw2': 'Scrap Metal',
    'int.gob.sw3': 'WEEE (free)',
    'int.gob.sw4': 'EO-RS Folder',
    'int.gob.lbl.entity': 'Public Entity *',
    'int.gob.ph.entity': 'E.g. Regional Directorate / Provincial Municipality',
    'int.gob.lbl.sender': 'Responsible Officer *',
    'int.gob.ph.sender': 'Name & office (OCP / Procurement)',
    'int.gob.lbl.contact': 'Email or Phone *',
    'int.gob.ph.contact': 'email@entity.gob.pe or WhatsApp',
    'int.gob.lbl.detail': 'Details (optional)',
    'int.gob.ph.detail': 'E.g. Resolution No., vehicle count or estimated tonnage',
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
    'ft.services': 'Services',
    'ft.srv.1': 'ESG Campaigns & Scrap Metal Valorization',
    'ft.srv.2': '24/7 Road Contingencies & Salvage',
    'ft.srv.3': 'Non-Hazardous Sludge Evacuation (Schedule 06)',
    'ft.srv.4': 'Used Cooking Oil (UCO) Collection',
    'ft.srv.5': 'Public Auctions & Asset Disposal (OCP)',
    'ft.srv.6': 'No-Cost WEEE Removal (Schedule 05)',
    'ft.channels': 'Secure Channels',
    'ft.alliance': 'Verified Steel-Mill Valorization',
    'ft.partners': 'Verifiable alliances: Corporación Aceros Arequipa S.A. · SENASA (Perú Sano SRL)',
    'ft.l1': 'Corporate Portal',
    'ft.l2': 'Government Portal (OCP)',
    'ft.l3': 'Filing Desk ↗',
    'ft.l4': 'Complaints & Claims ↗',
    'ft.copy': '© 2026 Cuenca Colán E.I.R.L. All rights reserved.',
    'ft.arch': 'Circular Economy & Integrated Solid Waste Management · L.D. No. 1278',

    // Mesa de Partes Virtual (MPV)
    'mdp.sub': 'EO-RS-00208-2021-MINAM · VIRTUAL FILING DESK',
    'mdp.tab.1': 'Virtual Filing Desk',
    'mdp.tab.2': 'Complaints & Claims',
    'mdp.meta.hours': '24/7 Digital Filing · Office Hours Mon–Fri 08:00–18:00',
    'mdp.dest': 'Protected Official Channel · EO-RS MINAM',
    'mdp.title.tramite': 'MPV Filing Registration — Virtual Filing Desk',
    'mdp.badge.limit': 'Instant receipt · Max 25 MB per file',
    'mdp.select': '-- Select --',
    'mdp.chars': 'Remaining characters:',
    'mdp.sec.admin': 'Applicant / Sender Information',
    'mdp.sec.claimant': 'Claimant Information & Details (Law No. 29571)',
    'mdp.sec.files': 'Files to Attach',
    'mdp.sec.evidence': 'Supporting Evidence (Optional)',
    'mdp.doc.type': 'ID Type & Number *',
    'mdp.doc.hint': 'For companies or public entities, enter your 11-digit RUC.',
    'mdp.btn.validate': 'Validate',
    'mdp.tr.doctype': 'Procedure *',
    'mdp.tr.subject': 'Subject *',
    'mdp.tr.subject.ph': 'Clearly enter the subject, letter number, or procedure name.',
    'mdp.tr.org': 'Entity / Company *',
    'mdp.tr.org.ph': 'E.g. Regional Directorate / Company Name',
    'mdp.tr.sender.ph': 'Responsible person (name & role) *',
    'mdp.tr.docid.ph': 'ID number',
    'mdp.tr.content': 'Content *',
    'mdp.tr.content.ph': 'Enter the detailed content of your request or filing.',
    'mdp.tr.address': 'Address',
    'mdp.tr.address.ph': 'Enter address or office location (optional)',
    'mdp.tr.email': 'Email *',
    'mdp.tr.email.ph': 'email@entity.gob.pe',
    'mdp.tr.auth': 'I authorize the digital receipt and Filing Desk communications to be sent to this email address.',
    'mdp.tr.phone': 'Mobile Phone *',
    'mdp.file.lbl': 'File:',
    'mdp.file.select': 'Select file',
    'mdp.file.none': 'No file selected...',
    'mdp.file.desc': 'File description:',
    'mdp.file.desc.ph': 'E.g. Signed letter / Resolution / Annexes',
    'mdp.file.attach': 'Attach',
    'mdp.file.clear': 'Remove all',
    'mdp.file.rules': 'Up to 10 files (max 25 MB per file · SHA-256 verification). Allowed formats: pdf, doc, docx, xls, xlsx, jpg, jpeg, png, zip, rar.',
    'mdp.th.file': 'File',
    'mdp.th.size': 'Size',
    'mdp.th.desc': 'Description',
    'mdp.th.action': 'Action',
    'mdp.table.empty': 'No files attached in this table.',
    'mdp.tr.link.toggle': '+ Paste Drive / OneDrive link (optional if filing exceeds 25 MB)',
    'mdp.btn.send': '✓ Submit',
    'mdp.btn.reset': 'Clear',
    'mdp.rc.type': 'Type *',
    'mdp.rc.ref': 'Service or Location *',
    'mdp.rc.ref.ph': 'Contracted service, order number, or incident location',
    'mdp.rc.org': 'Name / Company *',
    'mdp.rc.org.ph': 'Full name or company name',
    'mdp.rc.docid.ph': 'Document number',
    'mdp.rc.email': 'Email & Phone *',
    'mdp.rc.email.ph': 'email@example.com',
    'mdp.rc.detail': 'Incident Details *',
    'mdp.rc.detail.ph': 'Clearly describe the facts.',
    'mdp.rc.request': 'Expected Resolution *',
    'mdp.rc.request.ph': 'Expected action or response (max legal deadline: 15 business days)',
    'mdp.cargo.mail': 'Send / Attach via Email',
    'mdp.cargo.print': 'Print / Save PDF',
    'mdp.cargo.copy': 'Copy Receipt',
    'mdp.cargo.new': 'New filing',
    'mdp.ft.note': 'Virtual Filing Desk · Attachments up to 25 MB'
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
