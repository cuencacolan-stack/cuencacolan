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

    // Hero Empresas
    'hero.emp.h1': 'Scrap metal recycling and ESG projects <span class="font-editorial text-accent-light font-normal">tax-deductible before SUNAT</span> with MINAM backing.',
    'hero.emp.desc': 'We are a <strong class="text-white font-semibold">MINAM-authorized Solid Waste Operator (EO-RS)</strong> in Peru executing ESG scrap-metal collection and steel-mill recycling in the Amazon under a B2B Service Order. Your company <strong class="text-white font-semibold">deducts 100% before SUNAT</strong>, recovers VAT (IGV), and receives an <strong class="text-white font-semibold">EO-RS Recycling & Valorization Certificate</strong> backed by calibrated weighbridge tickets from <strong class="text-white font-semibold">Aceros Arequipa S.A.</strong>',
    'hero.cta.proposal': 'Request Proposal',
    'hero.cta.mdp': 'Filing Desk',

    // Hero Gobierno
    'hero.gob.h1': 'Acquisition of state scrap and vehicles with <span class="font-editorial text-accent-light font-normal">upfront payment</span> and MINAM backing.',
    'hero.gob.desc': 'Authorized <strong class="text-white font-semibold">EO-RS MINAM (L.D. No. 1278)</strong> bidder for public and restricted auctions under <strong class="text-white font-semibold">Directive No. 0006-2021-EF/54.01</strong>: we buy and remove vehicles, machinery, and metal scrap with <strong class="text-white font-semibold">100% upfront payment</strong> to the State / CUT account; we also perform <strong class="text-white font-semibold">no-cost WEEE / IT equipment donation removal (no payment)</strong> under <strong class="text-white font-semibold">Directive No. 001-2020-EF/54.01</strong> for <strong class="text-white font-semibold">OCP & OCI</strong>.',

    // Emerald 3-Step Band
    'steps.emp.1.t': '01 / B2B SERVICE ORDER',
    'steps.emp.1.d': 'You hire a formal environmental service, recover VAT (IGV) credit, and deduct 100% of Income Tax before SUNAT.',
    'steps.emp.2.t': '02 / AMAZON VALORIZATION',
    'steps.emp.2.d': 'We execute selective scrap collection with SCTR-insured crews, electronic waybills (GRE), and calibrated Aceros Arequipa S.A. weighbridge weighing.',
    'steps.emp.3.t': '03 / AUDITABLE CO₂e TRACEABILITY',
    'steps.emp.3.d': 'We deliver an EO-RS Valorization Certificate, calibrated mill scale ticket, GPS photographic evidence, and avoided CO₂e calculation.',

    'steps.gob.1.t': '01 / EO-RS ACCREDITATION IN 24 H',
    'steps.gob.1.d': 'We deliver our active MINAM EO-RS Registry and complete legal bidder dossier aligned with DGA–MEF regulations.',
    'steps.gob.2.t': '02 / UPFRONT PAYMENT (SCRAP) · DONATION (WEEE)',
    'steps.gob.2.d': 'For vehicle and ferrous scrap auctions, we transfer 100% upfront to the CUT account. WEEE assets are received at no cost (donation), per law.',
    'steps.gob.3.t': '03 / OCI-READY DOCUMENTARY CLOSURE',
    'steps.gob.3.d': 'Dismantling with SCTR-insured personnel, EO-RS waybills, Handover Minutes, and Valorization / WEEE Schedule 05 Certificate.',

    // Section 01 Empresas
    'emp.s1.eyebrow': '01 — Authorized Solid Waste Operator (EO-RS)',
    'emp.s1.h2': 'Integrated Amazon operations with <span class="font-editorial font-normal text-accent">turnkey</span> execution.',
    'emp.s1.desc': 'We integrate into one authorized chain our <strong class="text-ink font-semibold">MINAM EO-RS Registry</strong>, field logistics across northern Peru since 2021, steel-mill recycling at <strong class="text-ink font-semibold">Corporación Aceros Arequipa S.A.</strong>, and <strong class="text-ink font-semibold">100% tax-deductible B2B invoicing before SUNAT</strong>.',
    'emp.s1.c1.t': 'Indefinite MINAM EO-RS Registry',
    'emp.s1.c2.t': 'Direct Steel-Mill Valorization Partner',
    'emp.s1.c3.t': 'Vehicle Sanitation & Biosecurity',
    'emp.s1.c4.t': 'Road Contingency Response',
    'emp.s1.c4.v': 'F. Belaúnde Terry Corridor (24/7)',
    'emp.s1.client.eyebrow': 'Your company · 15 minutes',
    'emp.s1.client.h3': 'Zero operational friction',
    'emp.s1.client.l1': 'Approve the environmental Service Order and share your corporate brand guidelines.',
    'emp.s1.client.l2': 'Book our invoice as a deductible expense (Art. 37 Income Tax Law) and recover VAT (IGV) credit.',
    'emp.s1.client.l3': 'Include the EO-RS Valorization Certificate and audiovisual report in your SMV Annual Sustainability Report.',
    'emp.s1.ops.eyebrow': 'Cuenca Colán EO-RS · 100% field',
    'emp.s1.ops.h3': 'We handle the entire technical operation',
    'emp.s1.ops.l1': 'Municipal coordination, SCTR-insured crew (Health & Pension), and selective collection in the basin.',
    'emp.s1.ops.l2': 'Transport in MINAM-registered EO-RS fleet with electronic waybills (GRE) and calibrated steel-mill weighbridge weighing.',
    'emp.s1.ops.l3': 'GPS photographic technical report, avoided GHG emissions calculation (t CO₂e), and EO-RS Valorization Certificate signed by a licensed Environmental Engineer.',

    // Official Seal
    'seal.badge': 'Official EO-RS Operation Seal',
    'seal.desc': 'Audited traceability under L.D. No. 1278 and S.D. No. 014-2017-MINAM with complete documentary backing.',
    'seal.desc.gob': 'MINAM-authorized bidder EO-RS-00208-2021-MINAM compliant with DGA–MEF Directives for OCP & OCI.',

    // Section 02 ESG Simulator
    'sim.eyebrow': '02 — ESG Impact & SUNAT Tax Shield Simulator',
    'sim.h2': 'Project your impact and <span class="font-editorial font-normal text-accent-light">tax savings</span> in real time.',
    'sim.label': 'ESG Campaign Investment (Service Order)',
    'sim.min': 'S/ 4,500 · Pilot',
    'sim.mid': 'S/ 24,000 · Quarterly',
    'sim.max': 'S/ 45,000 · Annual Corporate',
    'sim.m1.t': 'Valorized Metal Waste',
    'sim.m1.d': 'Backed by calibrated weighbridge tickets from Aceros Arequipa S.A.',
    'sim.m2.t': 'Avoided GHG Emissions',
    'sim.m2.d': 'Estimated using steel-recycling factor aligned with Peru Carbon Footprint (MINAM).',
    'sim.m3.t': 'SUNAT Tax Shield (29.5%)',
    'sim.m3.d': 'Corporate Income Tax deduction (Art. 37 LIR) plus VAT (IGV) credit.',
    'sim.note': 'Technical estimate based on Peru\'s standard 29.5% Third-Category Corporate Income Tax rate under a formal EO-RS Service Order.',
    'sim.cta': 'Request Proposal for this Scope',

    // Section 03 Sectors
    'sec.eyebrow': '03 — Industry Solutions',
    'sec.h2': 'Programs engineered for your industry\'s <span class="font-editorial font-normal text-accent">regulatory</span> framework.',
    'sec.t1': 'Banks, Credit Unions & Finance',
    'sec.t2': 'Insurers & Loss Adjusters',
    'sec.t3': 'Retail, Telecom & B Corps',
    'sec.t4': 'Contractors, Sludge & Catering',
    'sec.deliv.label': 'Technical documentation included in the Service Order',

    // Section 04 Audit Table
    'tbl.eyebrow': '04 — Tax & Regulatory Compliance',
    'tbl.h2': 'Documentary guarantees when contracting our EO-RS directly.',
    'tbl.desc': 'Technical standard built for Accounting, Compliance, External Audit, OEFA, and Corporate Sustainability teams.',
    'tbl.th1': 'Audit Criterion',
    'tbl.th2': 'Cuenca Colán E.I.R.L. (EO-RS MINAM) Backing',
    'tbl.r1.k': 'SUNAT Tax Deductibility',
    'tbl.r1.v': 'Environmental service invoice 100% deductible from Corporate Income Tax (Art. 37 LIR) + VAT (IGV) credit.',
    'tbl.r2.k': 'Material Valorization Traceability',
    'tbl.r2.v': 'Electronic waybills (GRE) and calibrated weighbridge tickets from direct intake at Corporación Aceros Arequipa S.A.',
    'tbl.r3.k': 'MINAM Environmental Authorization',
    'tbl.r3.v': 'Indefinite Authorized Registry <span class="font-mono-code text-xs text-ink font-semibold">EO-RS-00208-2021-MINAM</span> active under L.D. No. 1278 and S.D. No. 014-2017-MINAM.',
    'tbl.r4.k': 'ESG Proof & SIGERSOL Reporting',
    'tbl.r4.v': 'EO-RS Valorization Certificate or authorized sanitary landfill Final Disposal Certificate, with technical report signed by a licensed Environmental Engineer, GPS proof, and avoided t CO₂e.',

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

    // Intake Section (Empresas & Gobierno)
    'int.emp.h2': 'Request your technical <span class="font-editorial font-normal text-accent">proposal</span> in 20 seconds.',
    'int.emp.desc': 'Tell us which service you need and our Environmental Engineering team will send you a technical-economic proposal and EO-RS dossier.',
    'int.emp.meta1': 'ENVIRONMENTAL ENGINEERING:',
    'int.emp.meta2': 'PROPOSAL DELIVERY:',
    'int.sla': '< 24 BUSINESS HOURS',
    'int.emp.s1.t': 'Amazon ESG & Valorization Campaign',
    'int.emp.s1.tag': 'Banks · Credit Unions · Corporates',
    'int.emp.s1.d': 'SUNAT tax-deductible service + Aceros Arequipa weighbridge ticket + EO-RS Valorization Certificate.',
    'int.emp.s2.t': 'Road Contingencies & Salvage (24/7)',
    'int.emp.s2.d': 'Insurers & fleets: road cleanup (MINAM Annex 01), damaged cargo collection, and SENASA disinfection.',
    'int.emp.s3.t': 'Non-Hazardous Sludge (Schedule 06)',
    'int.emp.s3.d': 'WTP, WWTP, and biodigesters with Final Disposal Certificate valid for OEFA and SIGERSOL.',
    'int.emp.s4.t': 'Used Cooking Oil (UCO) & Non-Hazardous Waste',
    'int.emp.s4.d': 'Selective collection and formal traceability for hotels, industrial canteens, and agribusinesses.',
    'int.selected': 'Selected service',
    'int.change': '← Change service',
    'int.back': '← Back to services',
    'int.quickswitch': 'Quick switch:',
    'int.step1.short': '01 · Service',
    'int.step2.short': '02 · Details',
    'int.step3.short': '03 · Sent',
    'int.emp.sw1': 'Amazon ESG',
    'int.emp.sw2': '24/7 Salvage',
    'int.emp.sw3': 'Sludge Sched. 06',
    'int.emp.sw4': 'Used Oil UCO',
    'int.lbl.company': 'Company or Institution *',
    'int.ph.company': 'Company name',
    'int.lbl.sender': 'Responsible Person *',
    'int.ph.sender': 'Full name and role',
    'int.lbl.phone': 'WhatsApp or Phone (+51) *',
    'int.lbl.detail': 'Objective or Technical Scope *',
    'int.ph.detail': 'Service scope',
    'int.lbl.email': 'Corporate Email (Optional)',
    'int.ph.email': 'email@company.com',
    'int.emp.hint': 'You will receive our technical-economic proposal and EO-RS dossier via email',
    'int.emp.submit': 'Request Proposal',
    'int.emp.s3.eyebrow': 'Request Registered',
    'int.emp.s3.h3': 'We received your proposal request',
    'int.emp.s3.desc': 'Our Environmental Engineering team will send our technical-economic proposal and EO-RS dossier to your contact.',
    'int.emp.s3.k1': 'Requested service',
    'int.emp.s3.k2': 'Organization & Scope',
    'int.emp.s3.mail': 'Send Request via Email',
    'int.copy': 'Copy Summary',
    'int.new': 'New request',

    'int.gob.h2': 'Request our <span class="font-editorial font-normal text-accent">EO-RS</span> accreditation in 20 seconds.',
    'int.gob.desc': 'We will send our complete EO-RS legal bidder dossier (Tax ID, active MINAM Registry, and technical sheet) directly to your OCP office email.',
    'int.gob.meta1': 'OCP FILING DESK:',
    'int.gob.meta2': 'GENERAL MANAGEMENT:',
    'int.gob.meta3': 'EO-RS DOSSIER DELIVERY:',
    'int.gob.s1.t': 'Vehicle & Machinery Auctions',
    'int.gob.s1.d': 'Regional Transport, Regional Government, and Municipal yards with approved decommissioning resolution.',
    'int.gob.s2.t': 'Ferrous Scrap & Metal Structures',
    'int.gob.s2.d': 'Metal furniture, pipes, bridges, and ferrous lots under Basel List B B1010 / B1020.',
    'int.gob.s3.t': 'WEEE / E-Waste Donation & Removal',
    'int.gob.s3.tag': 'No-cost donation · No payment',
    'int.gob.s3.d': 'We do not purchase WEEE commercially. We receive equipment as a no-cost donation (MINAM Schedule 05 · Dir. 001-2020-EF/54.01).',
    'int.gob.s4.t': 'Request EO-RS Legal Bidder Folder',
    'int.gob.s4.d': 'Immediate delivery of Tax ID (RUC), indefinite MINAM Registry, and technical profile.',
    'int.gob.selected': 'Selected modality',
    'int.gob.change': '← Change modality',
    'int.gob.back': '← Back to modalities',
    'int.gob.step1.short': '01 · Modality',
    'int.gob.step2.short': '02 · Entity',
    'int.gob.sw1': 'Vehicles',
    'int.gob.sw2': 'Scrap Metal',
    'int.gob.sw3': 'Free WEEE',
    'int.gob.sw4': 'EO-RS Folder',
    'int.gob.lbl.entity': 'Public Entity & OCP Office *',
    'int.gob.ph.entity': 'Entity name',
    'int.gob.lbl.sender': 'Responsible Officer *',
    'int.gob.ph.sender': 'Full name and role',
    'int.gob.lbl.contact': 'Institutional Email or Phone *',
    'int.gob.ph.contact': 'Email or phone',
    'int.gob.lbl.detail': 'Region, Resolution or Estimated Tonnage *',
    'int.gob.ph.detail': 'Region or tonnage',
    'int.gob.hint': 'We will deliver our complete EO-RS legal bidder folder to your office',
    'int.gob.submit': 'Request EO-RS Bidder Folder',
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
    'mdp.side1.eyebrow': 'Filing Desk · Documents',
    'mdp.side1.h2': 'Formal dossier submission',
    'mdp.side1.desc': 'Every submission generates a unique receipt number (<span class="font-mono-code text-xs text-ink font-semibold">MDP-2026-XXXX</span>) with Lima timestamp and SHA-256 digital file fingerprint.',
    'mdp.side2.eyebrow': 'Law No. 29571 · User Protection',
    'mdp.side2.h2': 'Complaints & Claims Registry',
    'mdp.side2.desc': 'We process service claims, attention complaints, or field environmental observations. Formal response deadline: <strong class="text-ink">15 business days</strong>.',
    'mdp.fmt.lbl': 'Accepted Formats (Max 25 MB)',
    'mdp.fmt.desc': 'PDF, DOCX, XLSX, JPG, PNG, or ZIP archive. If your file exceeds 25 MB, you may include a Google Drive / OneDrive link.',
    'mdp.tr.doctype': 'Document Type *',
    'mdp.tr.org': 'Sending Entity or Company *',
    'mdp.tr.org.ph': 'Company or entity name',
    'mdp.tr.sender': 'Responsible Person *',
    'mdp.tr.sender.ph': 'Full name',
    'mdp.tr.docid': 'Tax ID (RUC) or National ID (DNI) *',
    'mdp.tr.docid.ph': 'ID number',
    'mdp.tr.email': 'Email for Digital Receipt *',
    'mdp.tr.email.ph': 'email@entity.com',
    'mdp.tr.phone': 'Phone / WhatsApp *',
    'mdp.tr.subject': 'Subject or Document No. *',
    'mdp.tr.subject.ph': 'Letter number or subject',
    'mdp.tr.file.lbl': 'Attach Document (Up to 25 MB)',
    'mdp.tr.file.name': 'Select or drag a file here',
    'mdp.tr.file.meta': 'PDF, DOCX, XLSX, ZIP, JPG or PNG · Max 25 MB',
    'mdp.browse': 'Browse',
    'mdp.tr.link': 'Alternative Drive / OneDrive Link (Optional)',
    'mdp.tr.hint': 'Simultaneous copy sent to all 3 corporate inboxes',
    'mdp.tr.submit': 'Submit Document',
    'mdp.rc.type': 'Submission Type *',
    'mdp.rc.org': 'Full Name or Company *',
    'mdp.rc.org.ph': 'Individual or company',
    'mdp.rc.docid': 'National ID (DNI) or Tax ID (RUC) *',
    'mdp.rc.docid.ph': 'Document number',
    'mdp.rc.email': 'Email for Formal Response *',
    'mdp.rc.email.ph': 'email@example.com',
    'mdp.rc.ref': 'Service, Order, or Location *',
    'mdp.rc.ref.ph': 'Service or location',
    'mdp.rc.detail': 'Details of Complaint or Claim *',
    'mdp.rc.detail.ph': 'Briefly describe the facts',
    'mdp.rc.request': 'Requested Action or Resolution *',
    'mdp.rc.request.ph': 'Expected resolution',
    'mdp.rc.file.lbl': 'Attach Evidence or Support (Optional · Up to 25 MB)',
    'mdp.rc.file.name': 'Select or drag supporting file here',
    'mdp.rc.file.meta': 'PDF, JPG/PNG photos, DOCX or ZIP · Max 25 MB',
    'mdp.rc.hint': 'Simultaneous copy sent to all 3 corporate inboxes',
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
