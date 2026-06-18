document.addEventListener('DOMContentLoaded', () => {
  // --- CORE UI CONTROLS ---

  // Sticky Header & Active Navigation Links on Scroll
  const header = document.getElementById('main-header');
  const sections = document.querySelectorAll('section');
  const navLinks = document.querySelectorAll('.nav-link');

  window.addEventListener('scroll', () => {
    // Add background shadow to header on scroll
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    // Update active nav link based on section in viewport
    let current = '';
    sections.forEach(section => {
      const sectionTop = section.offsetTop;
      const sectionHeight = section.clientHeight;
      if (window.scrollY >= sectionTop - 120) {
        current = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href').slice(1) === current) {
        link.classList.add('active');
      }
    });
  });

  // Mobile Menu Navigation Toggle
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const navMenu = document.getElementById('nav-menu');

  mobileMenuToggle.addEventListener('click', () => {
    navMenu.classList.toggle('active');
    const icon = mobileMenuToggle.querySelector('i');
    if (navMenu.classList.contains('active')) {
      icon.className = 'fa-solid fa-xmark';
    } else {
      icon.className = 'fa-solid fa-bars';
    }
  });

  // Close mobile menu when a nav link is clicked
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('active');
      mobileMenuToggle.querySelector('i').className = 'fa-solid fa-bars';
    });
  });

  // Light/Dark Theme Switcher Logic
  const themeToggleBtn = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  const currentTheme = localStorage.getItem('theme') || 'dark';

  document.body.setAttribute('data-theme', currentTheme);
  updateThemeIcon(currentTheme);

  themeToggleBtn.addEventListener('click', () => {
    let theme = document.body.getAttribute('data-theme');
    let newTheme = 'dark';
    
    if (theme === 'dark') {
      newTheme = 'light';
    }
    
    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
  });

  function updateThemeIcon(theme) {
    if (theme === 'dark') {
      themeIcon.className = 'fa-solid fa-sun';
    } else {
      themeIcon.className = 'fa-solid fa-moon';
    }
  }

  // --- DYNAMIC DATA BINDING ---
  let conferenceData = {};

  // Fetch all public content from Express API
  fetch('/api/content')
    .then(res => {
      if (!res.ok) throw new Error("Failed to load content API");
      return res.json();
    })
    .then(data => {
      conferenceData = data;
      renderGeneralInfo(data.general);
      startCountdown(data.general.countdownDate);
      renderTracks(data.tracks);
      renderImportantDates(data.importantDates);
      renderSpeakers(data.speakers);
      renderCommittee(data.committee);
      renderRegistration(data.registration);
      
      // Wire committee category filtering
      initCommitteeFilter(data.committee);
    })
    .catch(err => {
      console.error("Error populating landing page:", err);
    });

  // Render General Info in DOM
  function renderGeneralInfo(general) {
    if (!general) return;
    
    document.getElementById('hero-title').textContent = general.title;
    document.getElementById('hero-dates').textContent = general.dates;
    document.getElementById('hero-venue').textContent = general.venue;
    
    const submitBtn = document.getElementById('hero-submit-btn');
    if (general.submissionUrl) {
      submitBtn.href = general.submissionUrl;
    } else {
      submitBtn.style.display = 'none';
    }

    document.getElementById('about-text').textContent = general.aboutText || '';
    document.getElementById('contact-email').textContent = general.contactEmail || '';
    document.getElementById('contact-phone').textContent = general.contactPhone || '';
    document.getElementById('contact-address').textContent = general.venue || '';
  }

  // Countdown Timer Logic
  let countdownInterval;
  function startCountdown(targetDateStr) {
    if (!targetDateStr) return;
    const targetDate = new Date(targetDateStr).getTime();

    function updateTimer() {
      const now = new Date().getTime();
      const distance = targetDate - now;

      if (distance < 0) {
        clearInterval(countdownInterval);
        document.getElementById('countdown-timer').innerHTML = "<div class='glass-panel' style='padding: 1.5rem 3rem; font-weight: 700; color: var(--primary-color); font-size: 1.25rem;'>Conference is Live!</div>";
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      document.getElementById('days').textContent = String(days).padStart(2, '0');
      document.getElementById('hours').textContent = String(hours).padStart(2, '0');
      document.getElementById('minutes').textContent = String(minutes).padStart(2, '0');
      document.getElementById('seconds').textContent = String(seconds).padStart(2, '0');
    }

    updateTimer();
    countdownInterval = setInterval(updateTimer, 1000);
  }

  // Render Technical Tracks
  function renderTracks(tracks) {
    const container = document.getElementById('tracks-container');
    if (!container || !tracks) return;
    container.innerHTML = '';

    tracks.forEach((track, index) => {
      const card = document.createElement('div');
      card.className = 'glass-panel track-card';
      
      const topicsList = track.topics.map(topic => `<li>${topic}</li>`).join('');
      
      // Select icons for tracks dynamically based on index
      const icons = ['fa-microchip', 'fa-brain', 'fa-bolt', 'fa-wifi'];
      const icon = icons[index % icons.length];

      card.innerHTML = `
        <div class="track-icon">
          <i class="fa-solid ${icon}"></i>
        </div>
        <h3>${track.title}</h3>
        <ul class="track-topics">
          ${topicsList}
        </ul>
      `;
      container.appendChild(card);
    });
  }

  // Render Important Dates Timeline
  function renderImportantDates(dates) {
    const container = document.getElementById('dates-container');
    if (!container || !dates) return;
    container.innerHTML = '';

    // Sort dates if they represent real date objects, otherwise render in database order
    dates.forEach(d => {
      const item = document.createElement('div');
      item.className = `glass-panel timeline-item ${d.passed ? 'passed' : ''}`;
      item.innerHTML = `
        <div class="date-event">${d.event}</div>
        <div class="date-value">${d.date}</div>
      `;
      container.appendChild(item);
    });
  }

  // Render Keynote Speakers
  function renderSpeakers(speakers) {
    const container = document.getElementById('speakers-container');
    if (!container || !speakers) return;
    container.innerHTML = '';

    speakers.forEach(s => {
      const card = document.createElement('div');
      card.className = 'glass-panel speaker-card';
      
      // Handles fallback for speaker images if missing
      const imagePath = s.image || '/uploads/speaker_placeholder.jpg';

      card.innerHTML = `
        <div class="speaker-image-container">
          <img src="${imagePath}" class="speaker-img" alt="${s.name}" onerror="this.src='/uploads/speaker_placeholder.jpg'">
        </div>
        <div class="speaker-details">
          <h3 class="speaker-name">${s.name}</h3>
          <span class="speaker-affiliation">${s.affiliation}</span>
          <p class="speaker-bio">${s.bio}</p>
        </div>
      `;
      container.appendChild(card);
    });
  }

  // Render Committee Members list
  function renderCommittee(members, filterCategory = 'all') {
    const container = document.getElementById('committee-container');
    if (!container || !members) return;
    container.innerHTML = '';

    const filteredMembers = filterCategory === 'all' 
      ? members 
      : members.filter(m => m.category === filterCategory);

    if (filteredMembers.length === 0) {
      container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">No members listed in this category.</div>';
      return;
    }

    filteredMembers.forEach(m => {
      const card = document.createElement('div');
      card.className = 'glass-panel member-card';
      card.innerHTML = `
        <h4 class="member-name">${m.name}</h4>
        <span class="member-role">${m.role}</span>
        <span class="member-affiliation">${m.affiliation}</span>
      `;
      container.appendChild(card);
    });
  }

  // Committee Filtering Tabs logic
  function initCommitteeFilter(members) {
    const tabButtons = document.querySelectorAll('#committee-tabs .tab-btn');
    tabButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        tabButtons.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        const category = e.target.getAttribute('data-category');
        renderCommittee(members, category);
      });
    });
  }

  // Render Registration Details Table
  function renderRegistration(regList) {
    const container = document.getElementById('registration-container');
    if (!container || !regList) return;
    container.innerHTML = '';

    if (regList.length === 0) {
      container.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-secondary);">Registration categories are not set.</td></tr>';
      return;
    }

    regList.forEach(r => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><strong>${r.category}</strong></td>
        <td>${r.national}</td>
        <td>${r.international}</td>
      `;
      container.appendChild(row);
    });
  }
});
