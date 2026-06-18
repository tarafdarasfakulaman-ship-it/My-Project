document.addEventListener('DOMContentLoaded', () => {
  console.log("IECS 2026 Client Binder Active");

  // Fetch all public conference content
  fetch('/api/content')
    .then(res => {
      if (!res.ok) throw new Error("Failed to fetch database content");
      return res.json();
    })
    .then(data => {
      // 1. Check if we are on the landing page or leadership page
      const path = window.location.pathname;
      
      if (path.includes('leadership')) {
        renderLeadershipPage(data);
      } else {
        renderLandingPage(data);
      }
      
      // Wire up general mobile menu toggle (common for both pages)
      initMobileMenu();
    })
    .catch(err => {
      console.error("Error binding database data:", err);
    });

  // --- MOBILE NAV TOGGLE (Vanilla Fallback for Next.js scripts) ---
  function initMobileMenu() {
    // Find mobile menu button and nav links wrapper
    // In Tailwind Next.js, mobile menus are usually toggled via state. We can search for the button.
    const buttons = document.querySelectorAll('button');
    let menuBtn = null;
    for (let b of buttons) {
      // Find button containing menu icon or aria-label
      if (b.getAttribute('aria-label') && b.getAttribute('aria-label').toLowerCase().includes('menu') || b.querySelector('svg')) {
        menuBtn = b;
        break;
      }
    }
    
    // Find the mobile links container (usually a div with hidden / flex classes next to nav or inside header)
    const navs = document.querySelectorAll('nav, div');
    let mobileMenu = null;
    for (let n of navs) {
      if (n.getAttribute('class') && n.getAttribute('class').includes('md:hidden') && n.getAttribute('class').includes('flex')) {
        mobileMenu = n;
        break;
      }
    }
    
    if (menuBtn && mobileMenu) {
      menuBtn.addEventListener('click', () => {
        mobileMenu.classList.toggle('hidden');
      });
    }
  }

  // --- COUNTDOWN TIMER ---
  let countdownInterval;
  function startCountdown(targetDateStr) {
    if (!targetDateStr) return;
    const targetDate = new Date(targetDateStr).getTime();

    // Find the countdown text elements
    // The numbers are usually standard text elements inside a container.
    // Let's locate the elements displaying the numbers.
    const divs = Array.from(document.querySelectorAll('div, span, p'));
    let daysEl = null, hoursEl = null, minsEl = null, secsEl = null;

    for (let d of divs) {
      const txt = d.innerText.trim().toLowerCase();
      if (txt === 'days') {
        daysEl = d.previousElementSibling || d.parentElement.querySelector('div, span');
      } else if (txt === 'hours') {
        hoursEl = d.previousElementSibling || d.parentElement.querySelector('div, span');
      } else if (txt === 'minutes' || txt === 'mins') {
        minsEl = d.previousElementSibling || d.parentElement.querySelector('div, span');
      } else if (txt === 'seconds' || txt === 'secs') {
        secsEl = d.previousElementSibling || d.parentElement.querySelector('div, span');
      }
    }

    function updateTimer() {
      const now = new Date().getTime();
      const distance = targetDate - now;

      if (distance < 0) {
        clearInterval(countdownInterval);
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      if (daysEl) daysEl.textContent = String(days).padStart(2, '0');
      if (hoursEl) hoursEl.textContent = String(hours).padStart(2, '0');
      if (minsEl) minsEl.textContent = String(minutes).padStart(2, '0');
      if (secsEl) secsEl.textContent = String(seconds).padStart(2, '0');
    }

    updateTimer();
    countdownInterval = setInterval(updateTimer, 1000);
  }

  // --- RENDER LANDING PAGE ---
  function renderLandingPage(data) {
    const general = data.general;
    
    // Update general texts
    const titleEl = document.getElementById('hero-title');
    if (titleEl) {
      titleEl.textContent = general.acronym ? general.acronym.split(' ')[0] : 'IECS';
    }
    
    const nextH2 = titleEl ? titleEl.nextElementSibling : null;
    if (nextH2 && nextH2.tagName === 'H2' && general.acronym) {
      const parts = general.acronym.split(' ');
      if (parts.length > 1) {
        nextH2.textContent = parts[1];
      }
    }
    
    const descEl = document.getElementById('hero-desc');
    if (descEl) descEl.textContent = general.title;
    
    const datesEl = document.getElementById('hero-dates');
    if (datesEl) datesEl.textContent = general.dates;
    
    const venueEl = document.getElementById('hero-venue');
    if (venueEl) venueEl.textContent = general.venue;
    
    const submitBtn = document.getElementById('hero-submit-btn');
    if (submitBtn) {
      submitBtn.href = general.submissionUrl || '#';
      submitBtn.textContent = 'Submit Paper';
    }
    
    const aboutEl = document.getElementById('about-text');
    if (aboutEl) aboutEl.textContent = general.aboutText;
    
    const contactEmail = document.getElementById('contact-email');
    if (contactEmail) {
      contactEmail.textContent = general.contactEmail;
      contactEmail.href = `mailto:${general.contactEmail}`;
    }
    
    const contactPhone = document.getElementById('contact-phone');
    if (contactPhone) {
      contactPhone.textContent = general.contactPhone;
      contactPhone.href = `tel:${general.contactPhone}`;
    }

    // Start countdown timer
    startCountdown(general.countdownDate);

    // Render dynamic dates list
    renderImportantDatesList(data.importantDates);

    // Render dynamic tracks list
    renderTracksList(data.tracks);

    // Render dynamic speakers list
    renderSpeakersList(data.speakers);

    // Render dynamic registration pricing cards
    renderRegistrationPricing(data.registration);
  }

  // Render Dates List inside index.html dates container
  function renderImportantDatesList(dates) {
    const container = document.getElementById('dates-grid');
    if (!container) return;
    container.innerHTML = '';
    
    // Set standard class list for responsive vertical alignment
    container.className = "space-y-4 sm:space-y-6 max-w-3xl mx-auto relative z-10";

    dates.forEach((d, idx) => {
      const item = document.createElement('div');
      item.className = `flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 sm:p-5 rounded-2xl border transition-all duration-300 ${d.passed ? 'bg-slate-50/50 border-slate-100 opacity-60' : 'bg-white border-slate-100 shadow-sm hover:shadow-md hover:border-purple-200'}`;
      
      const num = String(idx + 1).padStart(2, '0');
      
      item.innerHTML = `
        <div class="flex items-start gap-3 sm:gap-4 mb-2 sm:mb-0">
          <span class="text-lg sm:text-xl font-bold ${d.passed ? 'text-slate-400' : 'text-purple-600'}">${num}</span>
          <div>
            <h4 class="font-bold text-slate-800 text-sm sm:text-base ${d.passed ? 'line-through text-slate-400' : ''}">${d.event}</h4>
            <span class="text-[10px] sm:text-xs font-semibold uppercase tracking-wider block mt-0.5 ${d.passed ? 'text-red-500' : 'text-green-500'}">
              ${d.passed ? 'Deadline Passed' : 'Active'}
            </span>
          </div>
        </div>
        <div class="text-left sm:text-right mt-1 sm:mt-0">
          <span class="inline-block px-3 py-1 text-xs sm:text-sm font-bold rounded-lg ${d.passed ? 'bg-slate-100 text-slate-400' : 'bg-purple-100 text-purple-700'}">${d.date}</span>
        </div>
      `;
      container.appendChild(item);
    });
  }

  // Render Tracks List inside index.html tracks container
  function renderTracksList(tracks) {
    const container = document.getElementById('tracks-grid');
    if (!container) return;
    container.innerHTML = '';
    
    // Enforce grid class layout
    container.className = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto px-4";

    tracks.forEach((t, idx) => {
      const card = document.createElement('div');
      card.className = "group relative rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-lg p-5 sm:p-6 bg-white border border-slate-100 shadow-sm flex flex-col justify-between";
      
      const topicsList = t.topics.map(topic => `
        <li class="text-xs sm:text-sm text-slate-600 flex items-start gap-1.5 leading-relaxed">
          <span class="text-purple-600 font-bold">→</span>${topic}
        </li>
      `).join('');
      
      const icons = ['fa-brain', 'fa-microchip', 'fa-bolt', 'fa-wifi'];
      const icon = icons[idx % icons.length];

      card.innerHTML = `
        <div>
          <div class="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4 text-purple-700">
            <i class="fa-solid ${icon} text-lg sm:text-xl"></i>
          </div>
          <h3 class="font-bold text-slate-900 text-base sm:text-lg mb-3">${t.title}</h3>
          <ul class="space-y-1.5 list-none">
            ${topicsList}
          </ul>
        </div>
      `;
      container.appendChild(card);
    });
  }

  // Render Speakers List inside index.html speakers container
  function renderSpeakersList(speakers) {
    const container = document.getElementById('speakers-grid');
    if (!container) return;
    container.innerHTML = '';
    
    container.className = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto px-4";

    speakers.forEach(s => {
      const card = document.createElement('div');
      card.className = "bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 transition-all duration-300 hover:shadow-md hover:border-purple-200 flex flex-col";
      
      card.innerHTML = `
        <div class="h-60 overflow-hidden bg-slate-50 relative">
          <img src="${s.image}" alt="${s.name}" class="w-full h-full object-cover transition-all duration-500 hover:scale-105" onerror="this.src='/uploads/speaker_placeholder.jpg'">
        </div>
        <div class="p-5 sm:p-6 flex-grow flex flex-col gap-2">
          <h3 class="font-bold text-slate-900 text-base sm:text-lg">${s.name}</h3>
          <span class="text-xs sm:text-sm font-semibold text-purple-600">${s.affiliation}</span>
          <p class="text-xs sm:text-sm text-slate-500 leading-relaxed mt-2">${s.bio}</p>
        </div>
      `;
      container.appendChild(card);
    });
  }

  // Render Registration List inside index.html registration container
  function renderRegistrationPricing(registration) {
    const container = document.getElementById('registration-grid');
    if (!container) return;
    container.innerHTML = '';
    
    container.className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto px-4";

    registration.forEach(r => {
      const card = document.createElement('div');
      card.className = "bg-white rounded-2xl p-5 sm:p-6 border border-slate-100 shadow-sm hover:shadow-md hover:border-purple-200 text-center flex flex-col justify-between transition-all duration-300";
      
      card.innerHTML = `
        <div>
          <h3 class="text-xs sm:text-sm md:text-base font-bold text-purple-950 mb-3">${r.category}</h3>
          <div class="text-2xl sm:text-3xl font-black text-purple-600 mb-1">${r.national}</div>
          <p class="text-[10px] sm:text-xs text-slate-400 mb-4 uppercase tracking-wider font-semibold">Indian Delegate</p>
          <div class="text-lg sm:text-xl font-bold text-slate-700 mb-1">${r.international}</div>
          <p class="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider font-semibold">Foreign Delegate</p>
        </div>
        <div class="mt-5 pt-4 border-t border-slate-50 text-[10px] sm:text-xs text-slate-500 space-y-1.5 text-left">
          <div><span class="text-purple-600 font-bold">✓</span> Full Conference Access</div>
          <div><span class="text-purple-600 font-bold">✓</span> Presentation Kit</div>
          <div><span class="text-purple-600 font-bold">✓</span> High Tea & Luncheon</div>
        </div>
      `;
      container.appendChild(card);
    });
  }

  // --- RENDER LEADERSHIP/COMMITTEE PAGE ---
  function renderLeadershipPage(data) {
    const container = document.getElementById('committee-container');
    if (!container) return;
    
    // Clear everything inside except the introductory headings
    const headings = container.querySelector('div:first-child');
    const headingsHTML = headings ? headings.outerHTML : `
      <div class="text-center mb-12 sm:mb-16">
        <span class="text-fuchsia-600 font-semibold tracking-widest text-xs sm:text-sm uppercase mb-3 block">Conference Leadership</span>
        <h2 class="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900">Organizing Committee</h2>
      </div>
    `;
    
    container.innerHTML = headingsHTML;
    
    // Group committee by category
    const categories = {};
    data.committee.forEach(m => {
      if (!categories[m.category]) {
        categories[m.category] = [];
      }
      categories[m.category].push(m);
    });

    // Render each category group
    Object.keys(categories).forEach(cat => {
      const groupWrapper = document.createElement('div');
      groupWrapper.className = "mb-16 sm:mb-20 max-w-6xl mx-auto px-4";
      
      const members = categories[cat];
      const gridId = `grid-${cat.replace(/\s+/g, '-').toLowerCase()}`;
      
      groupWrapper.innerHTML = `
        <h3 class="text-lg sm:text-xl font-bold text-slate-800 border-b border-slate-100 pb-3 mb-8 text-center sm:text-left uppercase tracking-wider">${cat}</h3>
        <div id="${gridId}" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"></div>
      `;
      container.appendChild(groupWrapper);
      
      const gridContainer = document.getElementById(gridId);
      members.forEach(m => {
        const card = document.createElement('div');
        card.className = "group bg-gradient-to-br from-purple-50/50 to-fuchsia-50/50 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-100/80 hover:shadow-md hover:border-purple-200 transition-all duration-300 text-center flex flex-col justify-between";
        
        // Handles committee member photo fallback
        const hasImage = m.image && m.image !== '';
        const imageHTML = hasImage ? `
          <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden mx-auto mb-4 border-2 border-purple-200 shadow-sm relative bg-slate-50">
            <img src="${m.image}" alt="${m.name}" class="w-full h-full object-cover" onerror="this.parentElement.innerHTML = '<div class=\"w-full h-full flex items-center justify-center bg-purple-100 text-purple-700 font-bold text-lg\">${m.name.substring(0,2).toUpperCase()}</div>'">
          </div>
        ` : `
          <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-purple-100 mx-auto mb-4 flex items-center justify-center text-purple-700 font-bold text-lg shadow-inner">
            ${m.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
          </div>
        `;

        card.innerHTML = `
          <div>
            ${imageHTML}
            <h4 class="font-bold text-slate-900 mb-1 text-base sm:text-lg">${m.name}</h4>
            <p class="text-xs sm:text-sm font-semibold text-purple-600 mb-1">${m.role}</p>
          </div>
          <p class="text-xs text-slate-500 mt-2 leading-normal">${m.affiliation}</p>
        `;
        gridContainer.appendChild(card);
      });
    });
  }
});
