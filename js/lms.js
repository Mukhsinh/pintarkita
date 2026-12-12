/**
 * PINTARKITA - LMS Engine (Learning Management System)
 * Layanan dari PT. AKADEMI PROFESIONAL INDONESIA (AKAPRO)
 * Khusus Manajemen Rumah Sakit (BLUD/RSUD/RS Swasta) & Fasyankes
 * Features: Video Tutorial, Modul PDF, Kuis Interaktif, Laporan Pelatihan PDF Resmi, Sertifikat Digital
 */

class PintarLmsEngine {
  constructor() {
    this.currentCourse = null;
    this.activeModuleIndex = 0;
    this.quizAnswers = {};
    this.userScore = null;
    this.studentName = localStorage.getItem('pintarkita_student_name') || 'dr. Siti Rahmawati, Sp.A, MARS';
    this.studentInst = localStorage.getItem('pintarkita_student_inst') || 'RSUD dr. Soeselo Slawi / RSUD Bendan';

    // Mock enrolled hospital staff database for Official Training Report
    this.studentRecords = [
      { no: 1, name: 'dr. Siti Rahmawati, Sp.A, MARS', institution: 'RSUD dr. Soeselo Slawi (BLUD)', course: 'Bimtek Penyusunan Unit Cost & Clinical Pathway RS (ABC Modifikasi)', progress: '100%', quizScore: 92, status: 'LULUS KOMPETEN', date: '16 Okt 2026' },
      { no: 2, name: 'dr. Hendra Pratama, Sp.B', institution: 'RSUD dr. R. Goeteng Purbalingga', course: 'Bimtek Distribusi Insentif Jasa Pelayanan RS Terintegrasi KPI', progress: '100%', quizScore: 88, status: 'LULUS KOMPETEN', date: '15 Okt 2026' },
      { no: 3, name: 'Wahyu Hidayat, SE, Ak.', institution: 'RSUD Bendan Kota Pekalongan', course: 'Bimtek Tata Kelola Keuangan RS: Anggaran, Penatausahaan & Lapkeu', progress: '100%', quizScore: 95, status: 'LULUS KOMPETEN', date: '14 Okt 2026' },
      { no: 4, name: 'Ns. Ratna Sari, S.Kep.', institution: 'RS Sungai Bahar Jambi', course: 'Bimtek Manajemen Risiko Terintegrasi Renstra RS & STARKES', progress: '95%', quizScore: 85, status: 'LULUS KOMPETEN', date: '13 Okt 2026' },
      { no: 5, name: 'dr. Bambang Irawan, Sp.KJ', institution: 'RSUD Mayjen HA Thalib Jambi', course: 'Bimtek Administrasi & Interpretasi Hasil Psikotes MMPI-2 RS', progress: '100%', quizScore: 96, status: 'LULUS KOMPETEN', date: '12 Okt 2026' },
      { no: 6, name: 'Dewi Lestari, A.Md.Keb.', institution: 'RS Ibu & Anak An-Nisa', course: 'Bimtek Manajemen Komplain, Survei Kepuasan (SKM) & PPID RS', progress: '100%', quizScore: 90, status: 'LULUS KOMPETEN', date: '11 Okt 2026' }
    ];
  }

  init() {
    this.renderCatalog();
    this.setupEvents();
  }

  renderCatalog(filterCategory = 'Semua Pelatihan', searchQuery = '') {
    const grid = document.getElementById('lms-course-grid');
    if (!grid) return;

    const courses = PINTAR_DATA.lms.courses;
    let filtered = (filterCategory === 'Semua Pelatihan' || filterCategory === 'Semua Kategori')
      ? courses
      : courses.filter(c => c.category === filterCategory);

    const q = (searchQuery || '').trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(c =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        (c.target && c.target.toLowerCase().includes(q))
      );
    }

    if (!filtered.length) {
      grid.innerHTML = `
        <div class="pel-empty-state" style="grid-column: 1 / -1;">
          <i class="fas fa-search"></i>
          <h4>Pelatihan tidak ditemukan</h4>
          <p>Coba kata kunci lain atau pilih kategori <strong>Semua Pelatihan RS</strong>.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map(course => `
      <div class="course-card pel-course-card">
        <div class="course-thumb-wrap">
          <img src="${course.thumbnail}" alt="${course.title}" class="course-thumb" loading="lazy" decoding="async">
          <span class="course-badge">${course.badge}</span>
          <span class="course-cat-tag">${course.category}</span>
        </div>
        <div class="course-body">
          <div class="course-meta">
            <span><i class="fas fa-clock"></i> ${course.duration}</span>
            <span><i class="fas fa-book-open"></i> ${course.lessonsCount} Modul</span>
            <span class="text-warning"><i class="fas fa-star"></i> ${course.rating}</span>
          </div>
          <h4 class="course-title" title="${course.title}">${course.title}</h4>
          <p class="course-desc" title="${course.description}">${course.description}</p>
          <div class="course-target">
            <i class="fas fa-hospital-user text-primary"></i> <span>Sasaran: <strong>${course.target}</strong></span>
          </div>
          <div class="course-footer">
            <button class="pel-open-course-btn open-course-btn" data-id="${course.id}">
              <i class="fas fa-play-circle"></i> <span>Buka Pembelajaran Online</span> <i class="fas fa-arrow-right"></i>
            </button>
          </div>
        </div>
      </div>
    `).join('');

    // Attach click events
    grid.querySelectorAll('.open-course-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const courseId = btn.dataset.id;
        this.openCoursePlayer(courseId);
      });
    });
  }

  setupEvents() {
    let activeCategory = 'Semua Pelatihan';
    const searchInput = document.getElementById('lms-search-input');
    const searchBtn = document.getElementById('lms-search-btn');

    const runFilter = () => {
      const q = searchInput ? searchInput.value : '';
      this.renderCatalog(activeCategory, q);
    };

    // Category pills filter
    document.querySelectorAll('.lms-cat-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.lms-cat-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        activeCategory = pill.dataset.cat;
        runFilter();
      });
    });

    // Live search filter
    if (searchInput) {
      searchInput.addEventListener('input', runFilter);
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          runFilter();
        }
      });
    }
    if (searchBtn) {
      searchBtn.addEventListener('click', runFilter);
    }

    // Laporan Pelatihan PDF Trigger
    const laporanBtn = document.getElementById('btn-show-laporan');
    if (laporanBtn) {
      laporanBtn.addEventListener('click', () => this.showLaporanModal());
    }

    // Excel Export Trigger (if any)
    const exportExcelBtn = document.getElementById('btn-export-excel-alt');
    if (exportExcelBtn) {
      exportExcelBtn.addEventListener('click', () => this.exportToExcel());
    }

    // Certificate Generator Modal Trigger
    const certBtn = document.getElementById('btn-show-certificate');
    if (certBtn) {
      certBtn.addEventListener('click', () => this.showCertificateModal());
    }

    // Modal Close handlers
    const closePlayer = document.getElementById('close-lms-player');
    if (closePlayer) {
      closePlayer.addEventListener('click', () => {
        document.getElementById('lms-player-modal').classList.remove('open');
      });
    }

    const closeCert = document.getElementById('close-cert-modal');
    if (closeCert) {
      closeCert.addEventListener('click', () => {
        document.getElementById('cert-modal').classList.remove('open');
      });
    }

    const closeLaporan = document.getElementById('close-laporan-modal');
    if (closeLaporan) {
      closeLaporan.addEventListener('click', () => {
        document.getElementById('laporan-modal').classList.remove('open');
      });
    }

    const printLaporanBtn = document.getElementById('btn-print-laporan');
    if (printLaporanBtn) {
      printLaporanBtn.addEventListener('click', () => {
        window.print();
      });
    }
  }

  showLaporanModal() {
    const modal = document.getElementById('laporan-modal');
    if (!modal) return;

    const tbody = document.getElementById('laporan-table-body');
    if (tbody) {
      tbody.innerHTML = this.studentRecords.map(r => `
        <tr>
          <td class="text-center">${r.no}</td>
          <td><strong>${r.name}</strong></td>
          <td>${r.institution}</td>
          <td>${r.course}</td>
          <td class="text-center font-bold text-primary">${r.quizScore}</td>
          <td class="text-center"><span class="badge badge-success">${r.status}</span></td>
        </tr>
      `).join('');
    }

    modal.classList.add('open');
  }

  openCoursePlayer(courseId) {
    const course = PINTAR_DATA.lms.courses.find(c => c.id === courseId) || PINTAR_DATA.lms.courses[0];
    this.currentCourse = course;
    this.activeModuleIndex = 0;
    this.quizAnswers = {};
    this.userScore = null;
    this.isFullFocusMode = false;

    const subView = document.getElementById('view-pelatihan-detail');
    if (!subView) return;

    // Switch SPA view cleanly to full-page pelatihan sub-page
    document.querySelectorAll('.view-container').forEach(v => v.classList.remove('active'));
    subView.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    subView.innerHTML = `
      <div class="lms-subpage-root">
        <!-- 1. FULL-BLEED EXECUTIVE HERO HEADER -->
        <div class="lms-sub-hero">
          <div class="lms-sub-hero-bg" aria-hidden="true">
            <img src="assets/images/profil-hero-building.jpg" alt="" class="lms-sub-hero-img" loading="eager" decoding="async">
            <div class="lms-sub-hero-scrim"></div>
          </div>

          <div class="container lms-sub-hero-inner">
            <div class="lms-sub-topbar">
              <button type="button" class="lms-sub-back-btn" id="btn-back-pelatihan">
                <i class="fas fa-arrow-left"></i> Kembali ke Pelatihan
              </button>
              <span class="lms-sub-cat-chip">
                <i class="fas fa-graduation-cap"></i> ${course.category} &bull; ${course.duration}
              </span>
            </div>

            <div class="lms-sub-hero-text">
              <h1 class="lms-sub-h1">${course.title}</h1>
              <p class="lms-sub-tagline">Tingkatkan Kompetensi, Wujudkan Rumah Sakit yang Efisien dan Berkualitas</p>
            </div>
          </div>

          <!-- Sweeping Blue & Golden Wave -->
          <div class="lms-sub-hero-wave" aria-hidden="true">
            <svg viewBox="0 0 1440 120" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="lmsWaveBlue" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#0A3588"/>
                  <stop offset="50%" stop-color="#1360D8"/>
                  <stop offset="100%" stop-color="#0A2E7A"/>
                </linearGradient>
                <linearGradient id="lmsWaveGold" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#FF7A00" stop-opacity="0"/>
                  <stop offset="55%" stop-color="#FF9500"/>
                  <stop offset="100%" stop-color="#FDE047"/>
                </linearGradient>
              </defs>
              <path d="M720 68 C1020 56 1260 28 1440 0 L1440 46 C1240 72 980 86 720 82 Z" fill="url(#lmsWaveGold)"/>
              <path d="M0 44 C360 104 860 92 1440 16 L1440 120 L0 120 Z" fill="url(#lmsWaveBlue)"/>
              <path d="M0 72 C380 118 880 106 1440 42 L1440 120 L0 120 Z" fill="#EDF4FD"/>
            </svg>
          </div>
        </div>

        <!-- 2. FULL-WIDTH EXECUTIVE LEARNING STAGE CARD -->
        <div class="lms-sub-stage-band">
          <div class="container lms-sub-wide-container">
            <div class="lms-sub-card" id="lms-sub-card">
              <!-- Left Syllabus Sidebar -->
              <aside class="lms-sub-sidebar" id="lms-sub-sidebar">
                <div class="lms-syllabus-pill">
                  <i class="fas fa-play-circle"></i> Silabus Materi Bimbingan Teknis
                </div>

                <div class="lms-sub-mod-list" id="player-module-list">
                  <!-- Rendered via renderModuleList() -->
                </div>

                <div class="lms-sub-sidebar-actions">
                  <button type="button" class="lms-side-tool-btn" id="sub-btn-certificate">
                    <i class="fas fa-award"></i> Sertifikat Digital
                  </button>
                  <button type="button" class="lms-side-tool-btn" id="sub-btn-laporan">
                    <i class="fas fa-file-alt"></i> Laporan Diklat
                  </button>
                </div>
              </aside>

              <!-- Right Active Learning Content Area -->
              <div class="lms-sub-main">
                <div class="lms-sub-stage-bar">
                  <span class="lms-active-mod-label" id="lms-active-mod-label">Materi Aktif</span>
                  <button type="button" class="lms-expand-toggle-btn" id="btn-toggle-full-stage" title="Perluas tampilan materi secara penuh">
                    <i class="fas fa-expand-alt"></i> <span>Tampilan Penuh</span>
                  </button>
                </div>

                <div id="player-content-area" class="lms-sub-content-area">
                  <!-- Loaded via loadModuleContent() -->
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. BOTTOM ROYAL-NAVY TRUST RIBBON BAR -->
        <div class="lms-sub-bottom-ribbon">
          <div class="container lms-ribbon-inner">
            <div class="lms-ribbon-item"><i class="fas fa-shield-alt"></i> <span>Profesional</span></div>
            <div class="lms-ribbon-item"><i class="fas fa-lightbulb"></i> <span>Inovatif</span></div>
            <div class="lms-ribbon-item"><i class="fas fa-users"></i> <span>Kolaboratif</span></div>
            <div class="lms-ribbon-item"><i class="fas fa-trophy"></i> <span>Berorientasi Hasil</span></div>
          </div>
        </div>
      </div>
    `;

    // Bind back to Pelatihan catalog
    const backBtn = document.getElementById('btn-back-pelatihan');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (window.PintarKita) {
          window.PintarKita.switchView('pelatihan');
        }
      });
    }

    // Bind full-width focus mode toggle
    const toggleBtn = document.getElementById('btn-toggle-full-stage');
    const cardEl = document.getElementById('lms-sub-card');
    if (toggleBtn && cardEl) {
      toggleBtn.addEventListener('click', () => {
        this.isFullFocusMode = !this.isFullFocusMode;
        cardEl.classList.toggle('is-full-stage', this.isFullFocusMode);
        toggleBtn.innerHTML = this.isFullFocusMode
          ? '<i class="fas fa-compress-alt"></i> <span>Tampilkan Silabus</span>'
          : '<i class="fas fa-expand-alt"></i> <span>Tampilan Penuh</span>';
      });
    }

    // Bind sidebar certificate & laporan modals
    const subCertBtn = document.getElementById('sub-btn-certificate');
    if (subCertBtn) subCertBtn.addEventListener('click', () => this.showCertificateModal());
    const subLapBtn = document.getElementById('sub-btn-laporan');
    if (subLapBtn) subLapBtn.addEventListener('click', () => this.showLaporanModal());

    this.renderModuleList();
    this.loadModuleContent(0);
  }

  renderModuleList() {
    const listEl = document.getElementById('player-module-list');
    if (!listEl || !this.currentCourse) return;

    listEl.innerHTML = this.currentCourse.modules.map((m, idx) => `
      <button type="button" class="lms-mod-card ${idx === this.activeModuleIndex ? 'active' : ''}" data-idx="${idx}">
        <span class="lms-mod-icon ${m.type === 'video' ? 'icon-video' : m.type === 'pdf' ? 'icon-pdf' : 'icon-quiz'}">
          ${m.type === 'video' ? '<i class="fas fa-play"></i>' : m.type === 'pdf' ? '<i class="fas fa-file-pdf"></i>' : '<i class="fas fa-file-alt"></i>'}
        </span>
        <span class="lms-mod-text">
          <strong>${m.title}</strong>
          <small>${m.type === 'video' ? `Video Tutorial (${m.duration})` : m.type === 'pdf' ? `Buku Regulasi/Kerja PDF (${m.pages} Halaman)` : 'Kuis Evaluasi Kompetensi'}</small>
        </span>
      </button>
    `).join('');

    listEl.querySelectorAll('.lms-mod-card').forEach(item => {
      item.addEventListener('click', () => {
        const idx = Number(item.dataset.idx);
        this.activeModuleIndex = idx;
        this.renderModuleList();
        this.loadModuleContent(idx);
        // On smaller screens, scroll smoothly to the active module content
        if (window.innerWidth < 992) {
          const area = document.getElementById('player-content-area');
          if (area) area.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  loadModuleContent(index) {
    const contentArea = document.getElementById('player-content-area');
    if (!contentArea || !this.currentCourse) return;

    const mod = this.currentCourse.modules[index];
    if (!mod) return;

    const activeLbl = document.getElementById('lms-active-mod-label');
    if (activeLbl) {
      activeLbl.innerHTML = `<i class="${mod.type === 'video' ? 'fas fa-video' : mod.type === 'pdf' ? 'fas fa-file-pdf' : 'fas fa-clipboard-check'}"></i> ${mod.title}`;
    }

    if (mod.type === 'video') {
      const pdfModIdx = this.currentCourse.modules.findIndex(m => m.type === 'pdf');
      contentArea.innerHTML = `
        <div class="lms-video-stage">
          <div class="lms-video-frame">
            <video controls poster="${this.currentCourse.thumbnail}" class="responsive-video" playsinline>
              <source src="${mod.src || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'}" type="video/mp4">
              Browser Anda tidak mendukung pemutar video HTML5.
            </video>
          </div>
          <div class="lms-video-meta">
            <h3 class="lms-mod-heading"><i class="fas fa-video"></i> ${mod.title}</h3>
            <p class="lms-mod-summary">${mod.videoSummary || 'Materi bimbingan teknis interaktif disiapkan oleh narasumber praktisi rumah sakit dan konsultan manajemen PT. Akademi Profesional Indonesia.'}</p>
            <div class="lms-mod-badges-row">
              <div class="lms-mod-badges">
                <span class="lms-badge-hd"><i class="fas fa-check"></i> KUALITAS HD 1080P</span>
                <span class="lms-badge-std"><i class="fas fa-hospital"></i> STANDAR RS BLUD &amp; SWASTA</span>
              </div>
              <button type="button" class="lms-btn-outline-pdf" id="btn-jump-pdf-mod">
                <i class="fas fa-download"></i> Unduh Bahan Paparan PDF
              </button>
            </div>
          </div>
        </div>
      `;

      const jumpPdfBtn = document.getElementById('btn-jump-pdf-mod');
      if (jumpPdfBtn) {
        jumpPdfBtn.addEventListener('click', () => {
          if (pdfModIdx >= 0) {
            this.activeModuleIndex = pdfModIdx;
            this.renderModuleList();
            this.loadModuleContent(pdfModIdx);
          } else {
            window.print();
          }
        });
      }
    } else if (mod.type === 'pdf') {
      contentArea.innerHTML = `
        <div class="lms-pdf-stage">
          <div class="lms-pdf-toolbar">
            <div>
              <span class="lms-pdf-tag"><i class="fas fa-file-pdf"></i> DOKUMEN MODUL RESMI DIKLAT RS</span>
              <h3 class="lms-mod-heading mt-1">${mod.title}</h3>
            </div>
            <button type="button" class="lms-btn-primary-sm" onclick="window.print();">
              <i class="fas fa-print"></i> Cetak / Simpan PDF
            </button>
          </div>

          <div class="lms-pdf-sheet">
            <div class="lms-pdf-kop">
              <div>
                <strong>PT. AKADEMI PROFESIONAL INDONESIA (AKAPRO)</strong>
                <small>DIVISI DIKLAT &amp; KONSULTASI FASYANKES &bull; PINTARKITA</small>
              </div>
              <span class="lms-pdf-pages">${mod.pages || 32} Halaman</span>
            </div>

            <div class="lms-pdf-body">
              <h4>1. Dasar Hukum &amp; Standar Regulasi Rumah Sakit</h4>
              <p>${mod.pdfSummary || 'Pedoman teknis komprehensif yang dirancang untuk memperkuat tata kelola keuangan, manajemen risiko, dan operasional rumah sakit di Indonesia.'}</p>

              <h4>2. Kerangka Kerja Implementasi</h4>
              <ul>
                <li>Kepatuhan terhadap Permenkes No. 3/2023, Permendagri 79/2018 (BLUD), dan PMK No. 168/2023.</li>
                <li>Standar Akreditasi Rumah Sakit Kementerian Kesehatan RI (STARKES) dan ISO 31000:2018.</li>
                <li>Pemanfaatan sistem aplikasi terintegrasi untuk akuntabilitas saat pemeriksaan audit BPKP atau Inspektorat Daerah.</li>
              </ul>

              <h5 class="mt-3">3. LEMBAR KERJA SIMULASI RUMAH SAKIT</h5>
              <p>Peserta diharapkan menyelesaikan studi kasus riil unit cost, pembobotan indeks jaspel, atau grading risiko sebelum menempuh evaluasi kelulusan.</p>

              <div class="alert alert-info mt-4">
                <i class="fas fa-info-circle"></i> <strong>Petunjuk:</strong> Setelah menelaah dokumen ini, silakan klik <strong>Modul 3</strong> untuk mengerjakan Kuis Evaluasi Kompetensi dan mengklaim <strong>Sertifikat Digital</strong> resmi dari PT. AKAPRO.
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (mod.type === 'quiz') {
      this.renderInteractiveQuiz(contentArea);
    }
  }

  renderInteractiveQuiz(container) {
    const questions = PINTAR_DATA.lms.quizQuestions;

    container.innerHTML = `
      <div class="quiz-container glass-panel p-4">
        <div class="quiz-header border-bottom pb-3 mb-3 d-flex justify-content-between align-items-center">
          <div>
            <span class="badge badge-warning"><i class="fas fa-clipboard-check"></i> UJI KOMPETENSI DIKLAT RUMAH SAKIT</span>
            <h4 class="mt-1">Kuis Evaluasi Kompetensi Manajemen Rumah Sakit</h4>
            <p class="text-muted small">Jawab 5 pertanyaan berbasis studi kasus fasyankes. Nilai kelulusan minimal: <strong>80% (Benar 4 dari 5)</strong></p>
          </div>
          <div class="quiz-timer glass-inset p-2 text-center">
            <small class="text-muted">Sisa Waktu</small>
            <div class="font-bold text-danger" id="quiz-countdown">15:00</div>
          </div>
        </div>

        <form id="lms-quiz-form">
          <div class="quiz-questions-list">
            ${questions.map((q, qIdx) => `
              <div class="quiz-card glass-inset p-3 mb-3">
                <h6 class="font-bold mb-2">Soal ${qIdx + 1}: ${q.question}</h6>
                <div class="quiz-options">
                  ${q.options.map((opt, optIdx) => `
                    <label class="quiz-opt-label">
                      <input type="radio" name="q_${qIdx}" value="${optIdx}" required>
                      <span>${opt}</span>
                    </label>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>

          <div class="quiz-submit-bar text-center mt-4">
            <button type="submit" class="btn btn-primary btn-lg">
              <i class="fas fa-paper-plane"></i> Kirim Jawaban & Lihat Hasil Kelulusan
            </button>
          </div>
        </form>

        <div id="quiz-result-box" class="quiz-result-box mt-4" style="display: none;">
          <!-- Dynamically populated on submit -->
        </div>
      </div>
    `;

    const form = document.getElementById('lms-quiz-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.submitQuiz(form);
      });
    }
  }

  submitQuiz(form) {
    const questions = PINTAR_DATA.lms.quizQuestions;
    let correctCount = 0;

    questions.forEach((q, idx) => {
      const selected = form.querySelector(`input[name="q_${idx}"]:checked`);
      if (selected && Number(selected.value) === q.answer) {
        correctCount++;
      }
    });

    const score = Math.round((correctCount / questions.length) * 100);
    this.userScore = score;
    const isPassed = score >= 80;

    const resBox = document.getElementById('quiz-result-box');
    resBox.style.display = 'block';

    resBox.innerHTML = `
      <div class="glass-panel p-4 text-center ${isPassed ? 'border-success' : 'border-danger'}">
        <div class="result-icon font-xxl mb-2">
          ${isPassed ? '<i class="fas fa-trophy text-warning"></i>' : '<i class="fas fa-redo text-danger"></i>'}
        </div>
        <h3>${isPassed ? 'SELAMAT, ANDA DINYATAKAN LULUS KOMPETENSI!' : 'MAAF, ANDA BELUM MENCAPAI PASSING GRADE'}</h3>
        <div class="score-display my-2">
          <span class="font-bold font-xxl ${isPassed ? 'text-success' : 'text-danger'}">${score}</span>
          <span class="text-muted">/ 100 Poin</span>
        </div>
        <p class="lead">${isPassed 
          ? `Luar biasa! Anda menjawab benar ${correctCount} dari ${questions.length} soal. Sertifikat Digital Resmi PT. Akademi Profesional Indonesia telah diterbitkan secara otomatis.` 
          : `Anda menjawab benar ${correctCount} dari ${questions.length} soal. Anda dapat mengulang kembali materi video/PDF dan mencoba kuis lagi.`}
        </p>

        <div class="d-flex justify-content-center gap-3 mt-4">
          ${isPassed ? `
            <button class="btn btn-warning btn-lg" id="btn-claim-cert-inline">
              <i class="fas fa-award"></i> Lihat & Cetak Sertifikat Digital Resmi
            </button>
          ` : `
            <button class="btn btn-secondary" onclick="window.PintarLms.loadModuleContent(2);">
              <i class="fas fa-redo"></i> Coba Kuis Lagi
            </button>
          `}
        </div>
      </div>
    `;

    if (isPassed) {
      document.getElementById('btn-claim-cert-inline').addEventListener('click', () => {
        document.getElementById('lms-player-modal').classList.remove('open');
        this.showCertificateModal();
      });
    }
  }

  exportToExcel() {
    const headers = ['No', 'Nama Peserta', 'Asal Rumah Sakit / Fasyankes', 'Program Diklat Manajemen RS', 'Progres Materi', 'Nilai Ujian (0-100)', 'Status Kelulusan', 'Tanggal Selesai'];
    const rows = this.studentRecords.map((r, i) => [
      r.no,
      `"${r.name}"`,
      `"${r.institution}"`,
      `"${r.course}"`,
      r.progress,
      r.quizScore,
      r.status,
      r.date
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(row => row.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Laporan_Pelatihan_Manajemen_RS_AKAPRO_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    alert('✅ Sukses! Data laporan pelatihan berhasil diunduh dalam format Excel (CSV).');
  }

  showCertificateModal() {
    const modal = document.getElementById('cert-modal');
    if (!modal) return;

    const certId = `AKAPRO-RS/${new Date().getFullYear()}/X/${Math.floor(10000 + Math.random() * 90000)}`;
    const studentNameEl = document.getElementById('cert-name');
    const certCourseEl = document.getElementById('cert-course');
    const certIdEl = document.getElementById('cert-reg-id');
    const certDateEl = document.getElementById('cert-date');

    if (studentNameEl) studentNameEl.textContent = this.studentName;
    if (certCourseEl) certCourseEl.textContent = this.currentCourse ? this.currentCourse.title : 'Bimtek Penyusunan Unit Cost & Clinical Pathway Rumah Sakit (ABC Modifikasi)';
    if (certIdEl) certIdEl.textContent = certId;
    if (certDateEl) {
      const options = { year: 'numeric', month: 'long', day: 'numeric' };
      certDateEl.textContent = new Date().toLocaleDateString('id-ID', options);
    }

    modal.classList.add('open');

    // Name customizer inside modal
    const editNameBtn = document.getElementById('btn-edit-student-name');
    if (editNameBtn) {
      editNameBtn.onclick = () => {
        const newName = prompt('Masukkan Nama Lengkap Beserta Gelar Tenaga Kesehatan / Pejabat RS:', this.studentName);
        if (newName && newName.trim()) {
          this.studentName = newName.trim();
          localStorage.setItem('pintarkita_student_name', this.studentName);
          if (studentNameEl) studentNameEl.textContent = this.studentName;
        }
      };
    }
  }
}

window.PintarLms = new PintarLmsEngine();
