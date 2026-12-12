/**
 * PINTARKITA - Main Application Controller
 * Layanan dari PT. AKADEMI PROFESIONAL INDONESIA (AKAPRO)
 * Handles SPA navigation, dynamic landing page generation,
 * interactive tabs, WhatsApp direct messaging, and modals.
 */

class PintarKitaApp {
  constructor() {
    this.currentView = 'beranda';
    this.adminPhone = '6285726112001';
    this.picName = 'Mukhsin Hadi, SE, M.Si';
    // Cached DOM references for fast access
    this._domCache = {};
    // Simulator dispatcher map (replaces if-else chain)
    this._simMap = {
      'unit-cost-calc': 'renderUnitCostCalc',
      'jp-calculator': 'renderJpCalculator',
      'risk-matrix': 'renderRiskMatrix',
      'survey-demo': 'renderSurveyDemo',
      'clinic-billing': 'renderClinicBilling',
      'mmpi-simulator': 'renderMmpiSimulator'
    };
  }

  /** Cache a DOM element by id; only queries once */
  $(id) {
    if (!this._domCache[id]) {
      this._domCache[id] = document.getElementById(id);
    }
    return this._domCache[id];
  }

  /** Invalidate a cached element (after innerHTML replace) */
  $flush(id) {
    delete this._domCache[id];
  }

  init() {
    this.activeGalleryIndex = 0;
    this.currentGalleryFilter = 'all';

    // Critical path: navigation, hero/ecosystem, and active route first
    this.setupNavigation();
    this.setupProductCards();
    this.setupAppDropdown();
    this.setupBookSlider();
    this.renderPartnersMarquee();
    this.renderBerandaGalleryPreview();

    // Check URL hash for direct links (e.g., #pintar-uc, #pelatihan, #galeri)
    this.handleHashChange();
    window.addEventListener('hashchange', () => this.handleHashChange());

    // Defer non-critical off-screen views & modals to idle time for instant TTI
    const runIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 32));
    runIdle(() => {
      this.renderArticles();
      this.renderProfile();
      this.renderGallery('all');
      this.setupGalleryLightbox();
      this.setupArticleReader();
      this.setupPrintCertificate();
      if (window.PintarLms) window.PintarLms.init();
    });
  }

  updatePageSEO(routeKey) {
    const seoMap = {
      beranda: {
        title: 'PINTARKITA - Solusi Terpadu Manajemen Rumah Sakit & Fasyankes | PT. Akademi Profesional Indonesia',
        desc: 'Ekosistem aplikasi manajemen rumah sakit terpadu: PINTAR UC, PINTAR JP, PINTAR MR, PINTAR PUAS, PINTAR KLINIK, PINTAR MMPI-2, dan Pelatihan Diklat RS resmi PT. AKAPRO.'
      },
      profil: {
        title: 'Profil Perusahaan - PT. Akademi Profesional Indonesia (AKAPRO) | PINTARKITA',
        desc: 'Profil resmi PT. Akademi Profesional Indonesia (AKAPRO), pengembang ekosistem PINTARKITA: visi, misi, legalitas OSS-RBA, HAKI Kemenkumham, dan tim konsultan ahli RS.'
      },
      pelatihan: {
        title: 'Pelatihan & Bimtek Profesional Rumah Sakit | LMS PINTARKITA',
        desc: 'Program pelatihan dan bimbingan teknis online manajemen rumah sakit: Unit Cost ABC Modifikasi, Remunerasi Jaspel KPI, Manajemen Risiko, BLUD, dan Psikotes MMPI-2.'
      },
      artikel: {
        title: 'Berita & Jurnal Manajemen Rumah Sakit | PINTARKITA',
        desc: 'Kajian mendalam dan jurnal manajemen rumah sakit: pengendalian defisit INA-CBGs, formula remunerasi P1-P2-P3, Kepmenkes 1354/2024, dan tata kelola keuangan BLUD.'
      },
      galeri: {
        title: 'Galeri Kegiatan Bimtek & Implementasi Aplikasi | PINTARKITA',
        desc: 'Dokumentasi pelatihan, bimbingan teknis, FGD, dan pendampingan implementasi aplikasi PINTARKITA di berbagai rumah sakit dan instansi Indonesia.'
      }
    };

    let meta = seoMap[routeKey];
    if (!meta && PINTAR_DATA.products[routeKey]) {
      const p = PINTAR_DATA.products[routeKey];
      meta = {
        title: `${p.name} - ${p.fullName} | PINTARKITA`,
        desc: p.shortDesc || p.summary
      };
    }
    if (!meta) return;

    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl && meta.desc) descEl.setAttribute('content', meta.desc);
  }

  handleHashChange() {
    const hash = window.location.hash.replace('#', '').trim();
    if (!hash) {
      this.switchView('beranda');
      return;
    }

    if (['beranda', 'pelatihan', 'artikel', 'profil', 'galeri'].includes(hash)) {
      this.switchView(hash);
    } else if (PINTAR_DATA.products[hash]) {
      this.openProductLanding(hash);
    }
  }

  setupNavigation() {
    // Bottom nav bar items
    document.querySelectorAll('.bottom-nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const view = item.dataset.view;
        if (view === 'whatsapp') {
          // Direct open to WhatsApp Chat Admin
          window.open(`https://wa.me/${this.adminPhone}?text=Halo%20Admin%20PINTARKITA%20(PT.%20Akademi%20Profesional%20Indonesia),%20saya%20ingin%20berkonsultasi%20mengenai%20solusi%20aplikasi%20dan%20bimtek%20manajemen%20rumah%20sakit.`, '_blank');
          return;
        }
        if (view === 'aplikasi-sheet') {
          // Open Mobile Application Bottom Sheet
          const sheet = document.getElementById('mobile-app-modal');
          if (sheet) sheet.classList.add('open');
          return;
        }
        if (view) {
          window.location.hash = view;
          this.switchView(view);
        }
      });
    });

    // Close mobile app modal
    const closeAppModalBtn = document.getElementById('close-mobile-app-modal');
    if (closeAppModalBtn) {
      closeAppModalBtn.addEventListener('click', () => {
        document.getElementById('mobile-app-modal').classList.remove('open');
      });
    }

    // Top desktop nav items
    document.querySelectorAll('.top-nav-link[data-view]').forEach(link => {
      link.addEventListener('click', (e) => {
        const view = link.dataset.view;
        if (view) {
          window.location.hash = view;
          this.switchView(view);
        }
      });
    });

    // Brand logo clicks return to home
    const brandLogos = document.querySelectorAll('.brand-home-link');
    brandLogos.forEach(logo => {
      logo.addEventListener('click', () => {
        window.location.hash = 'beranda';
        this.switchView('beranda');
      });
    });

    // Hero "Mulai Sekarang" smooth scroll to ecosystem cards without changing SPA hash
    const heroMulaiBtn = document.getElementById('btn-hero-mulai');
    if (heroMulaiBtn) {
      heroMulaiBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const target = document.getElementById('ekosistem-aplikasi');
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    // Back to home buttons on landing pages
    document.querySelectorAll('.back-to-home-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        window.location.hash = 'beranda';
        this.switchView('beranda');
      });
    });

    // "Lihat Seluruh Galeri Foto" button on Beranda
    const seeAllGalleryBtn = document.getElementById('btn-see-all-gallery');
    if (seeAllGalleryBtn) {
      seeAllGalleryBtn.addEventListener('click', () => {
        window.location.hash = 'galeri';
        this.switchView('galeri');
      });
    }
  }

  switchView(viewName) {
    if (this.currentView === viewName && document.querySelector(`#view-${viewName}.active`)) return;
    this.currentView = viewName;
    this.updatePageSEO(viewName);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Batch DOM reads/writes in a single rAF for jank-free transition
    requestAnimationFrame(() => {
      // Hide all view containers in one pass
      const views = document.querySelectorAll('.view-container');
      for (let i = 0, len = views.length; i < len; i++) {
        views[i].classList.remove('active');
      }

      // Show target container
      const target = this.$(`view-${viewName}`) || document.getElementById(`view-${viewName}`);
      if (target) target.classList.add('active');

      // Update bottom nav active state in one pass
      const navItems = document.querySelectorAll('.bottom-nav-item');
      for (let i = 0, len = navItems.length; i < len; i++) {
        navItems[i].classList.toggle('active', navItems[i].dataset.view === viewName);
      }

      // Update desktop nav
      const topLinks = document.querySelectorAll('.top-nav-link');
      for (let i = 0, len = topLinks.length; i < len; i++) {
        topLinks[i].classList.toggle('active', topLinks[i].dataset.view === viewName);
      }
    });
  }

  setupProductCards() {
    // When clicking any product menu icon on Beranda
    document.querySelectorAll('.product-menu-item').forEach(item => {
      item.addEventListener('click', () => {
        const prodId = item.dataset.product;
        if (prodId) {
          window.location.hash = prodId;
          this.openProductLanding(prodId);
        }
      });
    });
  }

  openProductLanding(prodId) {
    const prod = PINTAR_DATA.products[prodId];
    if (!prod) return;

    this.currentView = `landing-${prodId}`;
    this.updatePageSEO(prodId);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Hide other views
    document.querySelectorAll('.view-container').forEach(c => {
      c.classList.remove('active');
    });

    const landingContainer = document.getElementById('view-landing-page');
    if (!landingContainer) return;

    landingContainer.innerHTML = this.buildLandingPageHTML(prod);
    landingContainer.classList.add('active');

    // Deselect bottom nav active states
    document.querySelectorAll('.bottom-nav-item').forEach(item => {
      item.classList.remove('active');
    });

    // Attach back button
    landingContainer.querySelector('.btn-back-home').addEventListener('click', () => {
      window.location.hash = 'beranda';
      this.switchView('beranda');
    });

    // Smooth scroll with sticky navbar offset for simulator action buttons
    landingContainer.querySelectorAll('a[href="#simulator-section"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const simSection = document.getElementById('simulator-section');
        if (simSection) {
          const topOffset = simSection.getBoundingClientRect().top + window.pageYOffset - 85;
          window.scrollTo({ top: topOffset, behavior: 'smooth' });
        }
      });
    });

    // PINTAR UC Seamless Poster Switcher & HD Lightbox Zoom
    const ucPosterStage = landingContainer.querySelector('#uc-poster-stage');
    const ucPosterImg = landingContainer.querySelector('#uc-active-poster-img');
    if (ucPosterStage && ucPosterImg) {
      let activePosterTitle = ucPosterStage.dataset.title || `Poster Resmi ${prod.name}`;
      landingContainer.querySelectorAll('.uc-poster-tab').forEach(tab => {
        tab.addEventListener('click', () => {
          landingContainer.querySelectorAll('.uc-poster-tab').forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          ucPosterImg.src = tab.dataset.src;
          activePosterTitle = tab.dataset.title || 'Poster Resmi PINTAR UC';
        });
      });
      ucPosterStage.addEventListener('click', () => {
        this.openImageLightbox(ucPosterImg.src, activePosterTitle);
      });
    }

    // Initialize simulator for this product
    // Dispatch simulator via lookup map (O(1) instead of if-else chain)
    if (prod.interactiveDemoType && this._simMap[prod.interactiveDemoType]) {
      // Defer simulator rendering to next frame for faster initial paint
      requestAnimationFrame(() => {
        const method = this._simMap[prod.interactiveDemoType];
        if (PINTAR_SIMULATORS[method]) {
          PINTAR_SIMULATORS[method]('landing-sim-slot');
        }
      });
    }
  }

  buildLandingPageHTML(p) {
    return this.buildExecutiveLandingHTML(p);
  }

  getExecutiveLandingConfig(p) {
    const configs = {
      'pintar-uc': {
        heroImg: 'assets/images/pintar-uc-hero-doctor.jpg',
        modulePill: 'Modul Manajemen Unit Cost &bull; PINTAR UC',
        h1Line1: 'Sistem Manajemen',
        h1Line2: 'Unit Cost Terintegrasi',
        h1Accent: 'Rumah Sakit',
        script1: 'Kelola Biaya dengan',
        script2: 'Lebih Cerdas!',
        heroChecks: [
          'Transparan &amp; Akurat dalam Setiap Perhitungan Biaya Riil',
          'Efisien, Cepat, dan Terintegrasi Clinical Pathway Medis',
          'Mendukung Pengambilan Keputusan Tarif &amp; Siap Audit BPKP'
        ],
        pillars: [
          { icon: 'fas fa-chart-line', title: 'Kinerja Lebih Optimal', desc: 'Efisiensi anggaran &amp; biaya BHP hingga 38%' },
          { icon: 'fas fa-shield-alt', title: 'Transparansi Penuh', desc: 'Alokasi biaya riil berbasis Cost Driver &amp; ABC' },
          { icon: 'fas fa-tachometer-alt', title: 'Keputusan Lebih Cepat', desc: 'Dasar ilmiah penetapan tarif &amp; klaim INA-CBGs' }
        ],
        solEyebrow: 'Solusi Terbaik untuk Rumah Sakit Modern',
        solHeading: 'Unit Cost Akurat,<br>Operasional Lebih Efisien',
        solChecks: [
          'Integrasi Data Biaya Lengkap &amp; Real-Time',
          'Analisis Mendalam untuk Strategi Tarif &amp; Remunerasi',
          'Antarmuka User Friendly, Mudah Digunakan Tim RS'
        ],
        posters: [
          { label: 'Infografis Arsitektur', icon: 'fas fa-project-diagram', src: 'assets/images/pintar-uc-info.jpg', title: 'Poster Resmi Arsitektur PINTAR UC' },
          { label: 'Poster Lengkap', icon: 'fas fa-image', src: 'assets/images/PINTAR UC.jpeg', title: 'Poster Lengkap Solusi PINTAR UC' }
        ],
        whyIcons: ['fas fa-trophy', 'fas fa-notes-medical', 'fas fa-headset', 'fas fa-layer-group'],
        quote: 'Dengan PINTAR UC, penyusunan unit cost di rumah sakit kami menjadi jauh lebih mudah, akurat berbasis biaya riil, dan transparan saat uji petik audit. Sangat direkomendasikan untuk Direksi RS!',
        ctaHeading: 'Siap Transformasi Pengelolaan Biaya Rumah Sakit Anda?',
        ctaSub: 'Hubungi tim konsultan PT. Akademi Profesional Indonesia sekarang untuk demo langsung PINTAR UC!'
      },
      'pintar-jp': {
        heroImg: 'assets/images/hero-beranda-team.jpg',
        modulePill: 'Modul Remunerasi &amp; KPI &bull; PINTAR JP',
        h1Line1: 'Distribusi Insentif',
        h1Line2: 'Jasa Pelayanan Terintegrasi',
        h1Accent: 'dengan KPI',
        script1: 'Adil, Transparan',
        script2: '&amp; Akuntabel!',
        heroChecks: [
          'Formula P1, P2, P3 Berkeadilan &amp; Berbasis Kinerja KPI',
          'Perhitungan Pajak PPh 21 TER PMK 168 &amp; BPJS Otomatis',
          'Slip Jaspel Digital Personal Real-Time ke Smartphone Nakes'
        ],
        pillars: [
          { icon: 'fas fa-balance-scale', title: 'Formula P1–P2–P3 Adil', desc: 'Remunerasi berbasis kinerja terukur &amp; transparan' },
          { icon: 'fas fa-file-invoice-dollar', title: 'PPh 21 TER Otomatis', desc: 'Patuh penuh regulasi PMK No. 168/2023' },
          { icon: 'fas fa-mobile-alt', title: 'Slip Digital Personal', desc: 'Akses rincian jaspel langsung dari HP pegawai' }
        ],
        solEyebrow: 'Solusi Remunerasi Rumah Sakit Modern',
        solHeading: 'Insentif Berkeadilan,<br>Kinerja SDM Melesat',
        solChecks: [
          'Pemetaan Skor Indeks Individu &amp; Unit Secara Objektif',
          'Mencegah Konflik Internal &amp; Ketidakpuasan Pembagian Jaspel',
          'Audit Trail Lengkap Siap Pemeriksaan Inspektorat &amp; BPK'
        ],
        posters: [
          { label: 'Poster Resmi PINTAR JP', icon: 'fas fa-image', src: 'assets/images/pintar-jp-info.jpg', title: 'Poster Resmi PINTAR JP - Remunerasi Jaspel & KPI' }
        ],
        whyIcons: ['fas fa-balance-scale', 'fas fa-calculator', 'fas fa-shield-alt', 'fas fa-users'],
        quote: 'PINTAR JP membuat perhitungan dan distribusi jasa pelayanan di rumah sakit kami jauh lebih cepat, transparan, dan minim komplain pegawai. Pajak PPh 21 TER juga langsung akurat!',
        ctaHeading: 'Siap Modernisasi Sistem Remunerasi &amp; Jaspel Rumah Sakit?',
        ctaSub: 'Jadwalkan presentasi dan simulasi skema P1–P2–P3 bersama tim ahli PT. Akademi Profesional Indonesia!'
      },
      'pintar-mr': {
        heroImg: 'assets/images/pintar-uc-hero-doctor.jpg',
        modulePill: 'Modul Manajemen Risiko &bull; PINTAR MR',
        h1Line1: 'Manajemen Risiko',
        h1Line2: 'Terintegrasi Renstra',
        h1Accent: 'Rumah Sakit',
        script1: 'Mitigasi Risiko',
        script2: 'Lebih Terukur!',
        heroChecks: [
          'Pemetaan Risiko Klinis &amp; Non-Klinis dalam Heatmap 5x5',
          'Selaras Penuh dengan Kepmenkes 1354/2024 &amp; ISO 31000',
          'Cascading KPI &amp; Strategic Map Terhubung Akreditasi RS'
        ],
        pillars: [
          { icon: 'fas fa-th', title: 'Heatmap Matriks 5x5', desc: 'Visualisasi profil risiko probabilitas &amp; dampak real-time' },
          { icon: 'fas fa-sitemap', title: 'Terintegrasi Renstra', desc: 'Penyelarasan langsung sasaran strategis &amp; KPI unit' },
          { icon: 'fas fa-shield-alt', title: 'Standar Akreditasi RS', desc: 'Sesuai Kepmenkes 1354/2024 &amp; ISO 31000:2018' }
        ],
        solEyebrow: 'Tata Kelola Risiko &amp; Strategi RS',
        solHeading: 'Kendali Risiko Klinis<br>&amp; Non-Klinis Terpadu',
        solChecks: [
          'Pemantauan Insiden Keselamatan Pasien &amp; Risiko Operasional',
          'Monitoring Rencana Tindak Pengendalian (RTP) per Unit Kerja',
          'Laporan Eksekutif Profil Risiko Siap Rapat Direksi &amp; Akreditasi'
        ],
        posters: [
          { label: 'Poster Resmi PINTAR MR', icon: 'fas fa-image', src: 'assets/images/pintar-mr-info.jpg', title: 'Poster Resmi PINTAR MR - Manajemen Risiko & Renstra RS' }
        ],
        whyIcons: ['fas fa-shield-alt', 'fas fa-th', 'fas fa-chart-pie', 'fas fa-clipboard-check'],
        quote: 'Integrasi Manajemen Risiko dan Renstra di PINTAR MR sangat membantu komite mutu dan direksi memantau mitigasi risiko secara real-time sekaligus memenuhi standar akreditasi rumah sakit.',
        ctaHeading: 'Siap Perkuat Tata Kelola Risiko &amp; Renstra Rumah Sakit?',
        ctaSub: 'Konsultasikan implementasi Manajemen Risiko terintegrasi bersama tim PT. Akademi Profesional Indonesia!'
      },
      'pintar-puas': {
        heroImg: 'assets/images/hero-beranda-team.jpg',
        modulePill: 'Modul SKM, Komplain &amp; PPID &bull; PINTAR PUAS',
        h1Line1: 'Manajemen Komplain,',
        h1Line2: 'Survei Kepuasan &amp;',
        h1Accent: 'PPID Terpadu',
        script1: 'Layanan Prima,',
        script2: 'Pasien Lebih Puas!',
        heroChecks: [
          '9 Unsur Baku Survei Kepuasan Masyarakat (PermenPAN-RB 14/2017)',
          'Tiket Aduan &amp; SLA Respon Keluhan Pasien Terpantau Direksi',
          'Keterbukaan Informasi Publik (PPID) Bebas Maladministrasi'
        ],
        pillars: [
          { icon: 'fas fa-poll-h', title: '9 Unsur Baku SKM', desc: 'Kalkulasi Indeks Kepuasan Masyarakat (IKM) otomatis' },
          { icon: 'fas fa-headset', title: 'SLA Respon Cepat', desc: 'Cegah keluhan pasien meluas &amp; viral di media sosial' },
          { icon: 'fas fa-file-alt', title: 'PPID Transparan', desc: 'Patuh UU No. 14/2008 &amp; standar Ombudsman RI' }
        ],
        solEyebrow: 'Solusi Pelayanan Publik Prima RS',
        solHeading: 'Respon Cepat Keluhan,<br>Indeks Kepuasan Optimal',
        solChecks: [
          'Pengisian Survei Mudah via QR Code di Setiap Poliklinik &amp; IGD',
          'Dashboard Tren Kepuasan &amp; Analisis Sentimen Layanan Real-Time',
          'Rekap Laporan IKM &amp; Penanganan Aduan Siap Cetak'
        ],
        posters: [
          { label: 'Poster Resmi PINTAR PUAS', icon: 'fas fa-image', src: 'assets/images/pintar-puas-info.jpg', title: 'Poster Resmi PINTAR PUAS - Komplain, SKM & PPID' }
        ],
        whyIcons: ['fas fa-smile', 'fas fa-bolt', 'fas fa-landmark', 'fas fa-chart-bar'],
        quote: 'Sejak menggunakan PINTAR PUAS, keluhan pasien langsung tertangani cepat sebelum viral dan laporan IKM 9 unsur selalu siap kapan pun dibutuhkan untuk evaluasi mutu maupun penilaian publik.',
        ctaHeading: 'Siap Tingkatkan Indeks Kepuasan &amp; Mutu Layanan RS Anda?',
        ctaSub: 'Hubungi kami untuk demo langsung sistem komplain, SKM, dan PPID terpadu PINTAR PUAS!'
      },
      'pintar-klinik': {
        heroImg: 'assets/images/pintar-uc-hero-doctor.jpg',
        modulePill: 'Modul SIM Klinik &amp; Pajak &bull; PINTAR KLINIK',
        h1Line1: 'Sistem Keuangan Klinik Terintegrasi :',
        h1Line2: 'Pendaftaran, Kasir, Manajemen Obat &amp; BMHP, Aset,',
        h1Accent: 'Laporan Keuangan dan Perpajakan',
        script1: 'Kelola Klinik',
        script2: 'Lebih Modern!',
        heroChecks: [
          'Pendaftaran, Antrean, Kasir POS Billing Obat &amp; BMHP, Laboratorium',
          'Kartu Stok Farmasi Otomatis dengan Peringatan Kadaluwarsa',
          'Laporan Keuangan Akuntansi SAK &amp; PPh 21 TER Dokter Otomatis'
        ],
        pillars: [
          { icon: 'fas fa-cash-register', title: 'Kasir dan Billing Layanan', desc: 'Pelayanan pasien cepat tanpa antrean panjang' },
          { icon: 'fas fa-pills', title: 'Stok Obat Akurat', desc: 'Kontrol mutasi farmasi &amp; notifikasi expired otomatis' },
          { icon: 'fas fa-file-invoice', title: 'Lapkeu &amp; Pajak SAK', desc: 'Laba rugi, arus kas &amp; PPh 21 TER PMK 168 otomatis' }
        ],
        solEyebrow: 'Solusi All-in-One Klinik Pratama &amp; Utama',
        solHeading: 'Operasional Klinik Rapi,<br>Keuangan &amp; Pajak Tertib',
        solChecks: [
          'Satu Platform Terpadu dari Front Office hingga Akuntansi',
          'Cegah Selisih Stok Obat &amp; Kebocoran Transaksi Kasir',
          'Laporan Laba Rugi Real-Time Dapat Dipantau Pemilik Kapan Saja'
        ],
        posters: [
          { label: 'Poster Resmi PINTAR KLINIK', icon: 'fas fa-image', src: 'assets/images/PINTAR KLINIK.jpg', title: 'Poster Resmi PINTAR KLINIK - SIM Klinik & Pajak' }
        ],
        whyIcons: ['fas fa-clinic-medical', 'fas fa-boxes', 'fas fa-chart-line', 'fas fa-percentage'],
        quote: 'PINTAR KLINIK merapikan seluruh alur pelayanan klinik kami dari pendaftaran, stok obat, kasir, sampai laporan laba rugi dan pajak dokter. Sangat mudah dipahami staf dan pemilik klinik!',
        ctaHeading: 'Siap Digitalisasi Operasional &amp; Keuangan Klinik Anda?',
        ctaSub: 'Jadwalkan demo gratis PINTAR KLINIK bersama tim konsultan PT. Akademi Profesional Indonesia!'
      },
      'pintar-mmpi-2': {
        heroImg: 'assets/images/hero-beranda-team.jpg',
        modulePill: 'Modul Psikotes MCU &bull; PINTAR MMPI2',
        h1Line1: 'Komputerisasi Psikotes',
        h1Line2: 'MMPI-2 Digital &amp;',
        h1Accent: 'Skoring Realtime',
        script1: 'Skoring Instan',
        script2: 'dalam Hitungan Detik!',
        heroChecks: [
          '567 Item Soal Baku Standar Internasional Berbasis Web',
          'Skoring Otomatis Real-Time &amp; Visualisasi Kurva T-Score',
          'Deteksi Validitas Kejujuran (L, F, K, VRIN, TRIN) Siap Psikiater'
        ],
        pillars: [
          { icon: 'fas fa-brain', title: '567 Soal Baku', desc: 'Sesuai standar baku internasional psikotes MMPI-2' },
          { icon: 'fas fa-bolt', title: 'Skoring Hitungan Detik', desc: 'Pangkas waktu olah hasil dari berhari-hari menjadi instan' },
          { icon: 'fas fa-user-check', title: 'Siap MCU Massal', desc: 'Ideal untuk MCU CPNS, Caleg, PPDS &amp; Direksi' }
        ],
        solEyebrow: 'Solusi Psikotes Kesehatan Jiwa RS',
        solHeading: 'Ujian Massal Cepat,<br>Profil Klinis Akurat',
        solChecks: [
          'Grafik Profil Skala Validitas &amp; Skala Klinis Otomatis',
          'Laporan Naratif Terstruktur Mempercepat Review Dokter Sp.KJ',
          'Mendukung Ratusan Peserta MCU Secara Bersamaan'
        ],
        posters: [
          { label: 'Poster Resmi PINTAR MMPI2', icon: 'fas fa-image', src: 'assets/images/PINTAR MMPI2.jpg', title: 'Poster Resmi PINTAR MMPI2 - Psikotes Realtime RS' }
        ],
        whyIcons: ['fas fa-brain', 'fas fa-stopwatch', 'fas fa-chart-area', 'fas fa-user-shield'],
        quote: 'Dengan PINTAR MMPI2, layanan MCU kesehatan jiwa di rumah sakit kami mampu menangani ratusan peserta secara bersamaan dengan hasil skoring kurva T-Score yang keluar seketika!',
        ctaHeading: 'Siap Modernisasi Layanan Psikotes MMPI-2 di Rumah Sakit Anda?',
        ctaSub: 'Hubungi tim kami untuk uji coba langsung dan presentasi PINTAR MMPI2!'
      }
    };

    const key = p.id === 'pintar-mmpi2' ? 'pintar-mmpi-2' : p.id;
    return configs[key] || configs['pintar-uc'];
  }

  buildExecutiveLandingHTML(p) {
    const cfg = this.getExecutiveLandingConfig(p);
    const waText = encodeURIComponent(`Halo Admin PINTARKITA (PT. Akademi Profesional Indonesia), kami dari Rumah Sakit / Fasyankes tertarik untuk jadwalkan demo dan konsultasi aplikasi ${p.name} (${p.fullName}). Mohon informasi lebih lanjut.`);
    const waLink = `https://wa.me/${this.adminPhone}?text=${waText}`;

    const whySource = (p.keunggulan && p.keunggulan.length >= 4) ? p.keunggulan.slice(0, 4) : (p.features || []).slice(0, 4);
    const firstPoster = cfg.posters[0];
    const hasMultiplePosters = cfg.posters.length > 1;

    return `
      <div class="uc-lp-root">

        <!-- 1. FULL-BLEED EXECUTIVE HERO SECTION -->
        <section class="uc-lp-hero">
          <div class="uc-lp-hero-bg" aria-hidden="true">
            <img src="${cfg.heroImg}" alt="" class="uc-lp-hero-img" fetchpriority="high" decoding="sync">
            <div class="uc-lp-hero-scrim"></div>
          </div>

          <div class="container uc-lp-hero-container">
            <div class="uc-lp-topbar-back">
              <button type="button" class="uc-back-pill btn-back-home">
                <i class="fas fa-arrow-left"></i> Kembali ke Beranda
              </button>
              <span class="uc-haki-chip">
                <i class="fas fa-certificate"></i> ${p.hakiNo || p.badge}
              </span>
            </div>

            <div class="uc-lp-hero-content">
              <div class="uc-lp-module-pill">
                <span class="uc-pill-check"><i class="fas fa-shield-alt"></i></span>
                <span>${cfg.modulePill}</span>
              </div>

              <h1 class="uc-lp-h1">
                <span>${cfg.h1Line1}</span>
                <span>${cfg.h1Line2}</span>
                <span class="uc-lp-h1-accent">${cfg.h1Accent}</span>
              </h1>

              <p class="uc-lp-lead">${p.summary}</p>

              <ul class="uc-lp-hero-checks">
                ${cfg.heroChecks.map(item => `<li><i class="fas fa-check-circle"></i> <span>${item}</span></li>`).join('')}
              </ul>

              <div class="uc-lp-hero-cta">
                <a href="#simulator-section" class="uc-btn-primary">
                  <span>Mulai Uji Coba</span> <i class="fas fa-arrow-right"></i>
                </a>
                <a href="${waLink}" target="_blank" class="uc-btn-secondary">
                  <span class="uc-play-dot"><i class="fas fa-play"></i></span>
                  <span>Jadwalkan Demo</span>
                </a>
              </div>
            </div>

            <!-- Mobile-only dedicated crisp hero visual -->
            <div class="uc-lp-hero-mobile-visual">
              <img src="${cfg.heroImg}" alt="${p.name} - ${p.fullName}" class="uc-lp-mobile-img" loading="eager" decoding="async">
              <div class="uc-lp-mobile-script">${cfg.script1} ${cfg.script2}</div>
            </div>

            <!-- Desktop Floating Handwritten Callout -->
            <div class="uc-lp-script-callout" aria-hidden="true">
              <span>${cfg.script1}</span>
              <span>${cfg.script2}</span>
            </div>
          </div>

          <!-- Sweeping Luminous Blue Wave -->
          <div class="uc-lp-hero-wave" aria-hidden="true">
            <svg viewBox="0 0 1440 120" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="ucHeroWaveBlue" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#0EA5E9" stop-opacity="0.22"/>
                  <stop offset="50%" stop-color="#0052D4" stop-opacity="0.88"/>
                  <stop offset="100%" stop-color="#0A2E7A" stop-opacity="0.96"/>
                </linearGradient>
              </defs>
              <path d="M0 90 C320 112 720 72 1120 26 C1260 10 1365 4 1440 0 L1440 120 L0 120 Z" fill="url(#ucHeroWaveBlue)"/>
              <path d="M0 78 C360 118 820 106 1180 68 C1310 54 1390 42 1440 34 L1440 120 L0 120 Z" fill="#F6FAFF"/>
            </svg>
          </div>
        </section>

        <!-- 2. FLOATING 3-PILLAR VALUE BAR -->
        <div class="container uc-lp-pillars-wrap">
          <div class="uc-lp-floating-pillars">
            ${cfg.pillars.map((pil, idx) => `
              ${idx > 0 ? '<div class="uc-pillar-divider" aria-hidden="true"></div>' : ''}
              <div class="uc-pillar-item">
                <div class="uc-pillar-icon"><i class="${pil.icon}"></i></div>
                <div class="uc-pillar-text">
                  <strong>${pil.title}</strong>
                  <span>${pil.desc}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- 3. SEAMLESS SOLUTION & OFFICIAL POSTER SHOWCASE -->
        <section class="uc-lp-poster-showcase">
          <div class="container">
            <div class="uc-poster-grid">
              <div class="uc-poster-info">
                <span class="uc-eyebrow-orange">${cfg.solEyebrow}</span>
                <h2 class="uc-section-h2">${cfg.solHeading}</h2>
                <p class="uc-section-p">${p.shortDesc || p.summary}</p>

                <ul class="uc-green-checks">
                  ${cfg.solChecks.map(item => `<li><i class="fas fa-check-circle"></i> <span>${item}</span></li>`).join('')}
                </ul>

                <div class="uc-poster-cta-wrap">
                  <a href="${waLink}" target="_blank" class="uc-btn-primary uc-btn-wide">
                    <span>Dapatkan Solusinya Sekarang</span> <i class="fas fa-arrow-right"></i>
                  </a>
                  <div class="uc-trust-micro">
                    <i class="fas fa-lock"></i> Aman &bull; ${p.hakiNo || 'Standar Regulasi Resmi'} &bull; Didukung Tim Profesional
                  </div>
                </div>
              </div>

              <div class="uc-poster-visual-col">
                ${hasMultiplePosters ? `
                <div class="uc-poster-switcher">
                  ${cfg.posters.map((pst, idx) => `
                    <button type="button" class="uc-poster-tab ${idx === 0 ? 'active' : ''}" data-src="${pst.src}" data-title="${pst.title}">
                      <i class="${pst.icon}"></i> ${pst.label}
                    </button>
                  `).join('')}
                </div>` : ''}

                <div class="uc-seamless-poster-stage" id="uc-poster-stage" data-title="${firstPoster.title}" title="Klik untuk memperbesar poster Ultra HD">
                  <img src="${firstPoster.src}" alt="${firstPoster.title}" id="uc-active-poster-img" class="uc-seamless-poster-img" loading="eager" decoding="async">
                  <span class="uc-poster-zoom-pill">
                    <i class="fas fa-search-plus"></i> Perbesar Poster HD
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 4. MENGAPA MEMILIH [PRODUCT]? (4-COLUMN CLEAN STRIP) -->
        <section class="uc-lp-why-section">
          <div class="container">
            <div class="uc-why-header">
              <div class="uc-eyebrow-lined">
                <span class="uc-line"></span>
                <span>Mengapa Memilih ${p.name}?</span>
                <span class="uc-line"></span>
              </div>
              <h2 class="uc-why-h2">Karena Kami Hadir dengan Solusi yang Terbukti &amp; Terpercaya</h2>
            </div>

            <div class="uc-why-grid">
              ${whySource.map((item, idx) => `
                <div class="uc-why-item">
                  <div class="uc-why-icon-circle">
                    <i class="${cfg.whyIcons[idx] || 'fas fa-check-circle'}"></i>
                  </div>
                  <h3>${item.title}</h3>
                  <p>${item.desc}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </section>

        <!-- 5. ANALISIS DAMPAK KRITIS (COMPACT EXECUTIVE CARDS) -->
        ${(p.dampakItems && p.dampakItems.length) ? `
        <section class="uc-lp-insights-section">
          <div class="container">
            <div class="uc-insights-header">
              <span class="uc-badge-danger-soft"><i class="fas fa-exclamation-triangle"></i> Analisis Risiko &amp; Konsekuensi</span>
              <h2 class="uc-why-h2">${p.dampakTitle || `4 Dampak Kritis Tanpa ${p.name}`}</h2>
            </div>
            <div class="uc-dampak-grid">
              ${p.dampakItems.slice(0, 4).map((item, idx) => `
                <div class="uc-dampak-card">
                  <div class="uc-dampak-num">0${idx + 1}</div>
                  <h4>${item.title}</h4>
                  <p>${item.desc}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </section>` : ''}

        <!-- 6. LIVE INTERACTIVE SIMULATOR -->
        <section class="uc-lp-sim-section" id="simulator-section">
          <div class="container">
            <div class="uc-why-header mb-4">
              <div class="uc-eyebrow-lined">
                <span class="uc-line"></span>
                <span>Uji Coba Interaktif Langsung</span>
                <span class="uc-line"></span>
              </div>
              <h2 class="uc-why-h2">Simulasi Fitur Interaktif ${p.name}</h2>
              <p class="uc-sim-sub">Rasakan kemudahan dan presisi perhitungan ${p.name} langsung pada browser Anda tanpa instalasi.</p>
            </div>
            <div id="landing-sim-slot"></div>
          </div>
        </section>

        <!-- 7. DARK ROYAL-BLUE WAVE TESTIMONIAL & CONVERSION BANNER -->
        <section class="uc-lp-bottom-banner">
          <div class="uc-banner-top-wave" aria-hidden="true">
            <svg viewBox="0 0 1440 80" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M0 0 L1440 0 L1440 24 C1120 76 740 72 360 32 C180 14 70 8 0 16 Z" fill="#F4F8FD"/>
            </svg>
          </div>

          <div class="container uc-banner-inner">
            <div class="uc-testimonial-col">
              <div class="uc-quote-mark" aria-hidden="true">&ldquo;</div>
              <blockquote class="uc-quote-text">${cfg.quote}</blockquote>
              <div class="uc-quote-author">
                <span class="uc-author-avatar"><i class="fas fa-user-md"></i></span>
                <div>
                  <strong>Tim Manajemen &amp; Direksi RS Mitra</strong>
                  <span>RSUD BLUD &amp; Rumah Sakit Swasta Indonesia</span>
                </div>
              </div>
            </div>

            <div class="uc-cta-col">
              <h2>${cfg.ctaHeading}</h2>
              <p>${cfg.ctaSub}</p>
              <a href="${waLink}" target="_blank" class="uc-btn-orange">
                <span>Hubungi Tim Kami</span> <i class="fas fa-arrow-right"></i>
              </a>
            </div>
          </div>
        </section>

        <!-- 8. CLEAN TRUST & COMPLIANCE FOOTER STRIP -->
        <div class="uc-lp-trust-footer">
          <div class="container uc-trust-footer-inner">
            <div class="uc-tf-brand">
              <img src="assets/icons/pintarkita-circle.svg" alt="PINTARKITA" width="36" height="36">
              <div>
                <strong class="uc-tf-name"><span>PINTAR</span><span class="uc-tf-orange">KITA</span></strong>
                <small>PT. Akademi Profesional Indonesia</small>
              </div>
            </div>

            <div class="uc-tf-badges">
              <span class="uc-tf-label">Kepatuhan:</span>
              ${(p.compliance || []).map(c => `<span class="uc-tf-chip"><i class="fas fa-check-circle"></i> ${c}</span>`).join('')}
            </div>

            <div class="uc-tf-slogan">
              Bersama Membangun<br><strong>Layanan Kesehatan yang Lebih Baik</strong>
            </div>
          </div>
        </div>

      </div>
    `;
  }

  renderArticles() {
    const grid = document.getElementById('articles-grid');
    if (!grid) return;

    grid.innerHTML = PINTAR_DATA.articles.map(art => `
      <article class="article-card art-card-modern" data-id="${art.id}">
        <div class="article-img-wrap">
          <img src="${art.image}" alt="${art.title}" class="article-thumb" loading="lazy" decoding="async">
          <span class="article-cat-tag">${art.category}</span>
        </div>
        <div class="article-body">
          <div class="article-meta">
            <span><i class="far fa-calendar-alt"></i> ${art.date}</span>
            <span><i class="far fa-clock"></i> ${art.readTime}</span>
          </div>
          <h3 class="article-title">${art.title}</h3>
          <p class="article-snippet">${art.summary}</p>
          <div class="article-author">
            <i class="fas fa-user-circle"></i> <span>${art.author}</span>
          </div>
          <button type="button" class="art-read-more-btn read-article-btn" data-id="${art.id}">
            <span>Baca Selengkapnya</span> <i class="fas fa-arrow-right"></i>
          </button>
        </div>
      </article>
    `).join('');

    // Clicking either the card or the read button opens the journal reader
    grid.querySelectorAll('.art-card-modern').forEach(card => {
      card.addEventListener('click', () => {
        this.openArticleModal(card.dataset.id);
      });
    });

    // Smooth scroll from Hero CTA to articles grid
    const exploreBtn = document.getElementById('btn-jelajahi-berita');
    if (exploreBtn && !exploreBtn.dataset.bound) {
      exploreBtn.dataset.bound = '1';
      exploreBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const anchor = document.getElementById('articles-list-anchor');
        if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  openArticleModal(artId) {
    const art = PINTAR_DATA.articles.find(a => a.id === artId);
    if (!art) return;
    this.activeArticle = art;

    const modal = document.getElementById('article-modal');
    if (!modal) return;

    const codeEl = document.getElementById('art-modal-journal-code');
    if (codeEl) {
      codeEl.innerHTML = `
        <span class="journal-cat-pill">${art.category}</span>
        <span class="journal-issue-code">${art.journalCode || 'JMRS • Kajian Manajemen RS'}</span>
      `;
    }

    document.getElementById('art-modal-title').textContent = art.title;
    document.getElementById('art-modal-meta').innerHTML = `
      <div class="journal-author-chip"><i class="fas fa-user-edit"></i> <span>${art.author}</span></div>
      <div class="journal-meta-chips">
        <span><i class="far fa-calendar-alt"></i> ${art.date}</span>
        <span><i class="far fa-clock"></i> ${art.readTime}</span>
      </div>
    `;

    const coverImg = document.getElementById('art-modal-cover');
    const coverWrap = document.getElementById('art-modal-cover-wrap');
    if (coverImg && coverWrap) {
      if (art.image) {
        coverImg.src = art.image;
        coverImg.alt = art.title;
        coverWrap.style.display = 'block';
      } else {
        coverWrap.style.display = 'none';
      }
    }

    const abstractEl = document.getElementById('art-modal-abstract');
    if (abstractEl) {
      const keywordsHtml = (art.keywords && art.keywords.length)
        ? `<div class="journal-keywords"><strong>Kata Kunci:</strong> ${art.keywords.map(k => `<span>${k}</span>`).join('')}</div>`
        : '';
      abstractEl.innerHTML = `
        <div class="journal-abstract-label"><i class="fas fa-book-open"></i> Ringkasan Eksekutif (Abstract)</div>
        <p>${art.abstract || art.summary}</p>
        ${keywordsHtml}
      `;
    }

    document.getElementById('art-modal-body').innerHTML = art.content;

    const refEl = document.getElementById('art-modal-references');
    if (refEl) {
      if (art.references && art.references.length) {
        refEl.style.display = 'block';
        refEl.innerHTML = `
          <h5><i class="fas fa-bookmark"></i> Daftar Pustaka &amp; Referensi Internasional</h5>
          <ol class="journal-ref-list">
            ${art.references.map(r => `<li>${r}</li>`).join('')}
          </ol>
        `;
      } else {
        refEl.style.display = 'none';
      }
    }

    const bodyScroll = modal.querySelector('.journal-modal-body');
    if (bodyScroll) bodyScroll.scrollTop = 0;

    modal.classList.add('open');
  }

  setupArticleReader() {
    const modal = document.getElementById('article-modal');
    const closeBtn = document.getElementById('close-article-modal');
    const printBtn = document.getElementById('btn-print-article');

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => {
        modal.classList.remove('open');
      });
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('open');
      });
    }

    if (printBtn) {
      printBtn.addEventListener('click', () => this.printActiveArticle());
    }
  }

  printActiveArticle() {
    const art = this.activeArticle;
    if (!art) return;

    const baseHref = window.location.href.split('#')[0].replace(/\/[^/]*$/, '/');
    const resolveAsset = (rel) => {
      if (!rel) return '';
      if (/^https?:\/\//i.test(rel)) return rel;
      return baseHref + rel.replace(/^\/+/, '');
    };

    const logoUrl = resolveAsset('assets/icons/pintarkita-main.svg');
    const coverUrl = resolveAsset(art.image);
    const keywordsHtml = (art.keywords && art.keywords.length)
      ? `<div class="keywords"><strong>Kata Kunci:</strong> ${art.keywords.map(k => `<span>${k}</span>`).join('')}</div>`
      : '';
    const refsHtml = (art.references && art.references.length)
      ? `
        <section class="references">
          <h3>Daftar Pustaka &amp; Referensi Internasional</h3>
          <ol>${art.references.map(r => `<li>${r}</li>`).join('')}</ol>
        </section>`
      : '';

    const waSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="15" height="15" style="vertical-align:-2px;flex-shrink:0;"><circle cx="16" cy="16" r="16" fill="#16A34A"/><path fill="#FFFFFF" d="M23.1 8.8A9.8 9.8 0 0 0 7.6 20.6L6.2 25.8l5.3-1.4a9.8 9.8 0 0 0 4.7 1.2h.1a9.8 9.8 0 0 0 6.8-16.8zm-6.8 15.1h-.1a8.1 8.1 0 0 1-4.1-1.1l-.3-.2-3.1.8.8-3-.2-.3a8.1 8.1 0 1 1 6.9 3.8zm4.5-6.1c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.7.8-.8 1-.2.2-.3.2-.6.1-.2-.1-1-.4-2-1.2-.7-.6-1.2-1.4-1.4-1.7-.1-.2 0-.4.1-.5l.4-.4c.1-.1.2-.3.2-.4.1-.2 0-.3 0-.4s-.6-1.4-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.2-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.4-.6 1.6-1.1.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.5-.3z"/></svg>`;

    const printDocHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>${art.title} - Jurnal PINTARKITA</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 15mm 16mm 18mm 16mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif;
      color: #1E293B;
      background: #FFFFFF;
      margin: 0;
      padding: 0;
      line-height: 1.72;
      font-size: 10.5pt;
    }
    /* Official Kop / Masthead */
    .kop-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 12px;
      border-bottom: 3px solid #0A3F97;
      position: relative;
      margin-bottom: 18px;
    }
    .kop-header::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: -6px;
      height: 2px;
      background: linear-gradient(90deg, #FF7A00 0%, #FBBF24 45%, #0A3F97 100%);
    }
    .kop-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .kop-logo {
      height: 44px;
      width: auto;
      display: block;
    }
    .kop-org {
      border-left: 1.5px solid #CBD5E1;
      padding-left: 12px;
    }
    .kop-org-name {
      font-size: 10pt;
      font-weight: 700;
      color: #0A2E7A;
      letter-spacing: 0.02em;
      line-height: 1.2;
    }
    .kop-org-sub {
      font-size: 7.5pt;
      color: #64748B;
      line-height: 1.35;
      margin-top: 2px;
    }
    .kop-right {
      text-align: right;
      flex-shrink: 0;
    }
    .kop-journal-badge {
      display: inline-block;
      background: #0A3F97;
      color: #FFFFFF;
      font-size: 7.5pt;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 3px 10px;
      border-radius: 999px;
      margin-bottom: 4px;
    }
    .kop-issue {
      font-size: 7.5pt;
      color: #475569;
      font-weight: 600;
    }
    /* Title & Byline */
    .art-cat {
      display: inline-block;
      background: #EEF5FF;
      color: #0A3F97;
      font-size: 8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 3px 10px;
      border-radius: 999px;
      margin-bottom: 8px;
    }
    h1.art-title {
      font-size: 18pt;
      font-weight: 700;
      color: #102B5C;
      line-height: 1.28;
      letter-spacing: -0.02em;
      margin: 0 0 10px 0;
    }
    .art-meta {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 8.8pt;
      color: #475569;
      padding: 8px 0;
      border-top: 1px solid #E2E8F0;
      border-bottom: 1px solid #E2E8F0;
      margin-bottom: 14px;
    }
    .art-meta strong {
      color: #102B5C;
    }
    .cover-wrap {
      margin: 0 0 16px 0;
      text-align: center;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid #E2E8F0;
      break-inside: avoid;
    }
    .cover-wrap img {
      width: 100%;
      max-height: 245px;
      object-fit: cover;
      display: block;
    }
    /* Abstract */
    .abstract-box {
      background: #F7FAFF;
      border: 1px solid #DBEAFE;
      border-left: 4px solid #0052D4;
      border-radius: 8px;
      padding: 12px 15px;
      margin-bottom: 16px;
      break-inside: avoid;
    }
    .abstract-label {
      font-size: 8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #0A3F97;
      margin-bottom: 5px;
    }
    .abstract-box p {
      font-size: 9.5pt;
      font-style: italic;
      color: #1E3A5F;
      margin: 0 0 8px 0;
      line-height: 1.62;
    }
    .keywords {
      font-size: 8pt;
      color: #475569;
    }
    .keywords span {
      display: inline-block;
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      color: #102B5C;
      font-weight: 600;
      padding: 1px 7px;
      border-radius: 999px;
      margin: 2px 3px 0 0;
    }
    /* Prose Body */
    .prose h4 {
      font-size: 11.5pt;
      font-weight: 700;
      color: #102B5C;
      margin: 16px 0 6px 0;
      page-break-after: avoid;
    }
    .prose p {
      margin: 0 0 10px 0;
      text-align: justify;
    }
    .prose ul {
      margin: 6px 0 12px 18px;
      padding: 0;
    }
    .prose li {
      margin-bottom: 5px;
      line-height: 1.62;
    }
    .journal-pullquote {
      margin: 14px 0;
      padding: 11px 14px;
      background: #FFFBEB;
      border-left: 4px solid #F59E0B;
      border-radius: 0 8px 8px 0;
      font-style: italic;
      font-weight: 600;
      color: #102B5C;
      font-size: 10pt;
      break-inside: avoid;
    }
    /* References */
    .references {
      margin-top: 18px;
      padding-top: 12px;
      border-top: 1.5px solid #CBD5E1;
      break-inside: avoid;
    }
    .references h3 {
      font-size: 10pt;
      font-weight: 700;
      color: #102B5C;
      margin: 0 0 8px 0;
    }
    .references ol {
      margin: 0;
      padding-left: 18px;
      font-size: 8.5pt;
      line-height: 1.55;
      color: #475569;
    }
    .references li {
      margin-bottom: 4px;
    }
    /* Official Footer with PIC & WhatsApp */
    .doc-footer {
      margin-top: 22px;
      padding-top: 10px;
      border-top: 2px solid #0A3F97;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      font-size: 8.5pt;
      color: #334155;
      break-inside: avoid;
    }
    .footer-brand strong {
      color: #0A2E7A;
    }
    .footer-pic {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      background: #F0FDF4;
      border: 1px solid #BBF7D0;
      padding: 5px 12px;
      border-radius: 999px;
      font-weight: 700;
      color: #102B5C;
    }
    .footer-wa {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: #15803D;
    }
  </style>
</head>
<body>
  <header class="kop-header">
    <div class="kop-left">
      <img src="${logoUrl}" alt="PINTARKITA" class="kop-logo">
      <div class="kop-org">
        <div class="kop-org-name">PT. AKADEMI PROFESIONAL INDONESIA (AKAPRO)</div>
        <div class="kop-org-sub">Pusat Konsultasi, Pelatihan &amp; Digitalisasi Tata Kelola Rumah Sakit<br>Perum Saphire Townhouse Blok C-3, Jl. Truntum, Pekalongan, Jawa Tengah</div>
      </div>
    </div>
    <div class="kop-right">
      <div class="kop-journal-badge">Jurnal Manajemen RS</div>
      <div class="kop-issue">${art.journalCode || 'JMRS • PINTARKITA'}</div>
    </div>
  </header>

  <main>
    <span class="art-cat">${art.category}</span>
    <h1 class="art-title">${art.title}</h1>
    <div class="art-meta">
      <div><strong>Penulis:</strong> ${art.author}</div>
      <div><strong>Terbit:</strong> ${art.date} &bull; ${art.readTime}</div>
    </div>

    ${coverUrl ? `<figure class="cover-wrap"><img src="${coverUrl}" alt="${art.title}"></figure>` : ''}

    <section class="abstract-box">
      <div class="abstract-label">Ringkasan Eksekutif (Abstract)</div>
      <p>${art.abstract || art.summary}</p>
      ${keywordsHtml}
    </section>

    <div class="prose">${art.content}</div>

    ${refsHtml}
  </main>

  <footer class="doc-footer">
    <div class="footer-brand">
      <strong>PINTARKITA</strong> &bull; PT. Akademi Profesional Indonesia (AKAPRO)
    </div>
    <div class="footer-pic">
      <span>PIC: Mukhsin Hadi</span>
      <span class="footer-wa">${waSvg} 085726112001</span>
    </div>
  </footer>
</body>
</html>`;

    // Use a hidden iframe so printing is never blocked by browser popup blockers
    let printFrame = document.getElementById('pintarkita-print-frame');
    if (printFrame) printFrame.remove();

    printFrame = document.createElement('iframe');
    printFrame.id = 'pintarkita-print-frame';
    printFrame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    document.body.appendChild(printFrame);

    const doc = printFrame.contentWindow.document;
    doc.open();
    doc.write(printDocHtml);
    doc.close();

    // Wait for logo & cover images inside iframe to finish loading before printing
    const triggerPrint = () => {
      try {
        printFrame.contentWindow.focus();
        printFrame.contentWindow.print();
      } catch (err) {
        window.print();
      }
    };

    const imgs = Array.from(doc.images || []);
    if (!imgs.length) {
      setTimeout(triggerPrint, 250);
    } else {
      let loaded = 0;
      let printed = false;
      const done = () => {
        if (printed) return;
        loaded++;
        if (loaded >= imgs.length) {
          printed = true;
          setTimeout(triggerPrint, 250);
        }
      };
      imgs.forEach(img => {
        if (img.complete) done();
        else {
          img.onload = done;
          img.onerror = done;
        }
      });
      // Fallback safety timeout so print always triggers even if an external font/img is slow
      setTimeout(() => {
        if (!printed) {
          printed = true;
          triggerPrint();
        }
      }, 1400);
    }
  }

  renderProfile() {
    const c = PINTAR_DATA.company;
    
    // Management & Expert Team (PDF Page 5)
    const advisorsGrid = document.getElementById('profile-advisors-grid');
    if (advisorsGrid && c.team) {
      advisorsGrid.innerHTML = c.team.map((m, idx) => {
        const isMaster = idx === 0;
        let icon = 'fa-user-tie';
        if (m.role.includes('Medis')) icon = 'fa-user-md';
        else if (m.role.includes('Paramedis')) icon = 'fa-user-nurse';
        else if (m.role.includes('Akuntansi')) icon = 'fa-chart-line';
        else if (m.role.includes('Risiko')) icon = 'fa-shield-alt';
        else if (m.role.includes('Operasional')) icon = 'fa-tasks';

        return `
        <div class="advisor-card glass-panel ${isMaster ? 'advisor-lead-card' : ''}">
          <div class="advisor-avatar-box">
            <div class="advisor-avatar">
              <i class="fas ${icon}"></i>
            </div>
          </div>
          <h5 class="advisor-name">${m.name}</h5>
          <span class="advisor-role ${isMaster ? 'role-badge-master' : ''}">${m.role}</span>
          <p class="advisor-desc">${m.desc}</p>
        </div>
      `;
      }).join('');
    }
  }

  getProvocativeHook(prodId) {
    const hooks = {
      'pintar-uc': {
        title: 'Berapa Ratus Juta Lagi Rumah Sakit Anda Boncos Akibat Tarif Tebak-tebakan?',
        desc: 'Kendalikan biaya riil tindakan medis & kunci tarif rasional sebelum audit membongkar kebocoran anggaran fasyankes.'
      },
      'pintar-jp': {
        title: 'Hentikan Konflik Internal & Kecemburuan Nakes Akibat Pembagian Jaspel yang Tidak Transparan!',
        desc: 'Terapkan formula berkeadilan P1, P2, P3 & integrasi pajak PPh 21 TER PMK 168 tanpa celah manipulasi.'
      },
      'pintar-mr': {
        title: 'Strategi Tanpa Risiko Itu Bunuh Diri, Risiko Tanpa Strategi Itu Mimpi Buruk Fasyankes!',
        desc: 'Deteksi dini potensi gugatan malpraktik, defisit likuiditas, & temuan BPKP sebelum menjadi bencana institusi.'
      },
      'pintar-puas': {
        title: 'Jangan Tunggu Keluhan Pasien Viral di Medsos Baru Rumah Sakit Kelabakan Bertindak!',
        desc: 'Tangkap komplain pasien realtime & penuhi 9 unsur mutu PermenPAN-RB No. 14/2017 sebelum reputasi anjlok.'
      },
      'pintar-klinik': {
        title: 'Masih Mencatat Keuangan Manual & Rawan Denda Pajak PMK 168? Amankan Klinik Anda Sekarang!',
        desc: 'Otomatisasi kasir POS, stok farmasi, billing tindakan, hingga laporan keuangan laba rugi dalam satu sentuhan.'
      },
      'pintar-mmpi-2': {
        title: 'Singkirkan Skoring Manual yang Menghabiskan Waktu & Rawan Salah Interpretasi Psikologis!',
        desc: 'Dapatkan profil psikogram T-Score & validitas akurat dalam hitungan detik untuk MCU Rumah Sakit.'
      },
      'pintar-mmpi2': {
        title: 'Singkirkan Skoring Manual yang Menghabiskan Waktu & Rawan Salah Interpretasi Psikologis!',
        desc: 'Dapatkan profil psikogram T-Score & validitas akurat dalam hitungan detik untuk MCU Rumah Sakit.'
      }
    };
    return hooks[prodId] || {
      title: 'Jangan Biarkan Tata Kelola Rumah Sakit Berjalan Tanpa Sistem Terukur!',
      desc: 'Tingkatkan akuntabilitas, transparansi, dan efisiensi manajemen fasyankes Anda hari ini bersama PT. AKAPRO.'
    };
  }

  renderPartnersMarquee() {
    const track = document.getElementById('partners-marquee-track');
    if (!track || !PINTAR_DATA.company || !PINTAR_DATA.company.partners) return;
    
    const partners = PINTAR_DATA.company.partners;
    // Duplicate for seamless infinite loop animation
    const allPartners = [...partners, ...partners];
    
    track.innerHTML = allPartners.map(p => `
      <div class="partner-card-ticker" title="Mitra Profesional PT. AKAPRO">
        <div class="partner-logo-wrap">
          <img src="${p.logo}" alt="Mitra Profesional" class="partner-logo-img" loading="lazy">
        </div>
      </div>
    `).join('');
  }

  setupBookSlider() {
    let currentPage = 0;
    const pages = document.querySelectorAll('.flipbook-page');
    const pills = document.querySelectorAll('.book-pill-btn');
    const currentIdxEl = document.getElementById('book-current-idx');
    const totalCountEl = document.getElementById('book-total-count');
    const prevBtn = document.getElementById('book-nav-prev');
    const nextBtn = document.getElementById('book-nav-next');
    const wrapper = document.getElementById('flipbook-wrapper');

    if (!pages.length) return;
    if (totalCountEl) totalCountEl.textContent = pages.length;

    let isFlipping = false;

    const showPage = (idx, direction = 'next') => {
      if (idx === currentPage || isFlipping) return;
      isFlipping = true;

      const oldPage = pages[currentPage];
      const newPage = pages[idx];

      // Add 3D book flip animations
      if (direction === 'next') {
        oldPage.classList.add('flipping-out-left');
        newPage.classList.add('flipping-in-right');
      } else {
        oldPage.classList.add('flipping-out-right');
        newPage.classList.add('flipping-in-left');
      }

      setTimeout(() => {
        pages.forEach((p, i) => {
          p.classList.remove('active', 'flipping-out-left', 'flipping-out-right', 'flipping-in-left', 'flipping-in-right');
          if (i === idx) p.classList.add('active');
        });

        pills.forEach((pill, i) => {
          pill.classList.toggle('active', i === idx);
        });

        if (currentIdxEl) currentIdxEl.textContent = idx + 1;
        currentPage = idx;
        isFlipping = false;
      }, 500);
    };

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const next = (currentPage + 1) % pages.length;
        showPage(next, 'next');
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        const prev = (currentPage - 1 + pages.length) % pages.length;
        showPage(prev, 'prev');
      });
    }

    pills.forEach((pill, idx) => {
      pill.addEventListener('click', () => {
        const dir = idx >= currentPage ? 'next' : 'prev';
        showPage(idx, dir);
      });
    });

    // Clicking the poster directly downloads the HD poster image cleanly
    document.querySelectorAll('.book-poster-frame').forEach((frame) => {
      frame.addEventListener('click', (e) => {
        if (!e.target.closest('a') && !e.target.closest('button')) {
          const img = frame.querySelector('.book-poster-img');
          const page = frame.closest('.flipbook-page');
          const rawTitle = (page && page.dataset.title) || (img && img.alt) || 'Poster-PINTARKITA';
          const src = img && img.getAttribute('src');
          if (src) {
            const extMatch = src.match(/\.(jpe?g|png|webp)$/i);
            const ext = extMatch ? extMatch[0].toLowerCase() : '.jpg';
            const safeName = rawTitle.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') + ext;
            const link = document.createElement('a');
            link.href = src;
            link.download = safeName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }
        }
      });
    });

    // Touch gesture swipe support (turning pages like a book)
    if (wrapper) {
      let touchStartX = 0;
      let touchEndX = 0;

      wrapper.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
      }, { passive: true });

      wrapper.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        const swipeDistance = touchEndX - touchStartX;
        if (Math.abs(swipeDistance) > 40) {
          if (swipeDistance < 0) {
            const next = (currentPage + 1) % pages.length;
            showPage(next, 'next');
          } else {
            const prev = (currentPage - 1 + pages.length) % pages.length;
            showPage(prev, 'prev');
          }
        }
      }, { passive: true });

      // Mouse drag support
      let isMouseDown = false;
      let mouseStartX = 0;

      wrapper.addEventListener('mousedown', (e) => {
        if (e.target.closest('a') || e.target.closest('button')) return;
        isMouseDown = true;
        mouseStartX = e.clientX;
      });

      window.addEventListener('mouseup', (e) => {
        if (!isMouseDown) return;
        isMouseDown = false;
        const diff = e.clientX - mouseStartX;
        if (Math.abs(diff) > 50) {
          if (diff < 0) {
            const next = (currentPage + 1) % pages.length;
            showPage(next, 'next');
          } else {
            const prev = (currentPage - 1 + pages.length) % pages.length;
            showPage(prev, 'prev');
          }
        }
      });
    }

    // Auto flip every 7 seconds (pauses on hover)
    let autoInterval = setInterval(() => {
      const next = (currentPage + 1) % pages.length;
      showPage(next, 'next');
    }, 7000);

    if (wrapper) {
      wrapper.addEventListener('mouseenter', () => clearInterval(autoInterval));
      wrapper.addEventListener('mouseleave', () => {
        clearInterval(autoInterval);
        autoInterval = setInterval(() => {
          const next = (currentPage + 1) % pages.length;
          showPage(next, 'next');
        }, 7000);
      });
    }
  }

  setupPrintCertificate() {
    const printBtn = document.getElementById('btn-print-certificate');
    if (printBtn) {
      printBtn.addEventListener('click', () => {
        window.print();
      });
    }
  }

  setupAppDropdown() {
    // Dropdown desktop sub-items
    document.querySelectorAll('.nav-sub-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const appId = item.dataset.app;
        const dropdownWrap = document.querySelector('.nav-dropdown-item-wrap');
        if (dropdownWrap) dropdownWrap.classList.remove('open');
        if (appId) {
          window.location.hash = appId;
          this.openProductLanding(appId);
        }
      });
    });

    // Mobile sheet app cards
    document.querySelectorAll('.mobile-app-card').forEach(card => {
      card.addEventListener('click', (e) => {
        const appId = card.dataset.app;
        const modal = document.getElementById('mobile-app-modal');
        if (modal) modal.classList.remove('open');
        if (appId) {
          window.location.hash = appId;
          this.openProductLanding(appId);
        }
      });
    });

    // Toggle dropdown on mobile/touch if needed
    const dropdownToggle = document.getElementById('btn-dropdown-apps');
    const dropdownWrap = document.querySelector('.nav-dropdown-item-wrap');
    if (dropdownToggle && dropdownWrap) {
      dropdownToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdownWrap.classList.toggle('open');
      });

      document.addEventListener('click', (e) => {
        if (!dropdownWrap.contains(e.target)) {
          dropdownWrap.classList.remove('open');
        }
      });
    }
  }

  renderGallery(filter = 'all') {
    const grid = document.getElementById('gallery-grid');
    if (!grid || !PINTAR_DATA.gallery) return;

    this.currentGalleryFilter = filter;
    const items = filter === 'all'
      ? PINTAR_DATA.gallery
      : PINTAR_DATA.gallery.filter(item => item.categorySlug === filter);

    grid.innerHTML = items.map((item) => {
      const globalIndex = PINTAR_DATA.gallery.findIndex(g => g.id === item.id);
      return `
        <div class="gallery-card glass-panel" data-index="${globalIndex}">
          <div class="gallery-thumb-wrap">
            <img src="${item.image}" alt="${item.title}" class="gallery-thumb" loading="lazy">
            <div class="gallery-badge"><i class="fas fa-tag"></i> ${item.badge}</div>
            <div class="gallery-overlay">
              <div class="gallery-zoom-icon">
                <i class="fas fa-search-plus"></i>
              </div>
            </div>
          </div>
          <div class="gallery-info">
            <div class="gallery-location-meta">
              <i class="fas fa-map-marker-alt"></i> <span>${item.location}</span>
            </div>
            <h4 class="gallery-title">${item.title}</h4>
            <p class="gallery-desc">${item.description}</p>
            <div class="gallery-footer-bar">
              <span class="gallery-speaker"><i class="fas fa-user-tie text-primary"></i> ${item.speaker}</span>
              <span class="btn-open-photo">Lihat Foto <i class="fas fa-arrow-right"></i></span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Attach click events on gallery cards
    grid.querySelectorAll('.gallery-card').forEach(card => {
      card.addEventListener('click', () => {
        const idx = parseInt(card.dataset.index, 10);
        this.openLightbox(idx);
      });
    });

    // Setup filter buttons
    document.querySelectorAll('.gallery-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.gallery-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderGallery(btn.dataset.filter);
      });
    });
  }

  renderBerandaGalleryPreview() {
    const container = document.getElementById('beranda-gallery-preview');
    if (!container || !PINTAR_DATA.gallery) return;

    // Show top 3 highlight photos on homepage
    const highlights = PINTAR_DATA.gallery.slice(0, 3);
    container.innerHTML = highlights.map((item, idx) => `
      <div class="gallery-card glass-panel" data-index="${idx}">
        <div class="gallery-thumb-wrap">
          <img src="${item.image}" alt="${item.title}" class="gallery-thumb" loading="lazy">
          <div class="gallery-badge"><i class="fas fa-award"></i> ${item.badge}</div>
          <div class="gallery-overlay">
            <div class="gallery-zoom-icon"><i class="fas fa-search-plus"></i></div>
          </div>
        </div>
        <div class="gallery-info">
          <div class="gallery-location-meta">
            <i class="fas fa-map-marker-alt"></i> <span>${item.location}</span>
          </div>
          <h4 class="gallery-title">${item.title}</h4>
          <p class="gallery-desc">${item.description}</p>
          <div class="gallery-footer-bar">
            <span class="gallery-speaker"><i class="fas fa-user-tie text-primary"></i> ${item.speaker}</span>
            <span class="btn-open-photo">Buka Detail <i class="fas fa-expand"></i></span>
          </div>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.gallery-card').forEach(card => {
      card.addEventListener('click', () => {
        const idx = parseInt(card.dataset.index, 10);
        this.openLightbox(idx);
      });
    });
  }

  setupGalleryLightbox() {
    const modal = document.getElementById('gallery-lightbox-modal');
    const closeBtn = document.getElementById('close-lightbox-modal');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => modal.classList.remove('open'));
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('open');
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const total = PINTAR_DATA.gallery.length;
        this.activeGalleryIndex = (this.activeGalleryIndex - 1 + total) % total;
        this.showLightboxPhoto(this.activeGalleryIndex);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const total = PINTAR_DATA.gallery.length;
        this.activeGalleryIndex = (this.activeGalleryIndex + 1) % total;
        this.showLightboxPhoto(this.activeGalleryIndex);
      });
    }

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (!modal || !modal.classList.contains('open')) return;
      if (e.key === 'Escape') modal.classList.remove('open');
      if (e.key === 'ArrowLeft') prevBtn && prevBtn.click();
      if (e.key === 'ArrowRight') nextBtn && nextBtn.click();
    });
  }

  openLightbox(index) {
    this.activeGalleryIndex = index;
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');
    if (prevBtn) prevBtn.style.display = 'flex';
    if (nextBtn) nextBtn.style.display = 'flex';
    this.showLightboxPhoto(index);
    const modal = document.getElementById('gallery-lightbox-modal');
    if (modal) modal.classList.add('open');
  }

  openImageLightbox(src, title) {
    const modal = document.getElementById('gallery-lightbox-modal');
    const img = document.getElementById('lightbox-img');
    const titleEl = document.getElementById('lightbox-title');
    const badge = document.getElementById('lightbox-badge');
    const meta = document.getElementById('lightbox-meta');
    const desc = document.getElementById('lightbox-desc');
    const download = document.getElementById('lightbox-download');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');

    if (img) {
      img.src = src;
      img.alt = title || 'Preview Dokumen';
    }
    if (titleEl) titleEl.textContent = title || 'Dokumen Resmi PINTARKITA';
    if (badge) badge.textContent = 'Poster & Arsitektur Resmi';
    if (meta) {
      meta.innerHTML = `<span><i class="fas fa-shield-alt text-primary"></i> Hak Kekayaan Intelektual PT. Akademi Profesional Indonesia</span>`;
    }
    if (desc) desc.textContent = 'Infografis resmi beresolusi tinggi menampilkan arsitektur sistem, alur proses bisnis fasyankes, serta dasar regulasi Kementerian Kesehatan & Kemendagri.';
    if (download) {
      download.href = src;
      download.setAttribute('download', src.split('/').pop());
    }
    if (prevBtn) prevBtn.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';
    if (modal) modal.classList.add('open');
  }

  showLightboxPhoto(index) {
    const item = PINTAR_DATA.gallery[index];
    if (!item) return;

    const img = document.getElementById('lightbox-img');
    const title = document.getElementById('lightbox-title');
    const badge = document.getElementById('lightbox-badge');
    const meta = document.getElementById('lightbox-meta');
    const desc = document.getElementById('lightbox-desc');
    const download = document.getElementById('lightbox-download');

    if (img) {
      img.src = item.image;
      img.alt = item.title;
    }
    if (title) title.textContent = item.title;
    if (badge) badge.textContent = item.category;
    if (meta) {
      meta.innerHTML = `
        <span><i class="fas fa-map-marker-alt text-danger"></i> ${item.location}</span> &bull; 
        <span><i class="fas fa-hospital text-primary"></i> ${item.institution}</span> &bull; 
        <span><i class="fas fa-user-tie text-success"></i> ${item.speaker}</span>
      `;
    }
    if (desc) desc.textContent = item.description;
    if (download) {
      download.href = item.image;
      download.setAttribute('download', item.image.split('/').pop());
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.PintarKita = new PintarKitaApp();
  window.PintarKita.init();
});
