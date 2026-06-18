document.addEventListener('DOMContentLoaded', () => {
  // Global reference to current conference database content
  let dbContent = {};

  // Tab switching navigation logic
  const tabButtons = document.querySelectorAll('.admin-nav .tab-btn');
  const sections = document.querySelectorAll('.admin-section');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      tabButtons.forEach(b => b.classList.remove('active'));
      sections.forEach(s => s.classList.remove('active'));

      btn.classList.add('active');
      const target = btn.getAttribute('data-target');
      document.getElementById(target).classList.add('active');
    });
  });

  // Logout operations
  document.getElementById('logout-btn').addEventListener('click', () => {
    fetch('/api/admin/logout', { method: 'POST' })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          window.location.href = 'login.html';
        }
      })
      .catch(err => {
        console.error("Logout failed:", err);
        showToast("Error logging out", "error");
      });
  });

  // --- INITIAL DATA FETCH & POPULATE ---
  function loadData() {
    fetch('/api/content')
      .then(res => {
        if (!res.ok) throw new Error("Failed to load content");
        return res.json();
      })
      .then(data => {
        dbContent = data;
        populateGeneralForm(data.general);
        populateDatesTable(data.importantDates);
        populateTracksTable(data.tracks);
        populateSpeakersTable(data.speakers);
        populateCommitteeTable(data.committee);
        populateRegistrationTable(data.registration);
      })
      .catch(err => {
        console.error("Error loading admin data:", err);
        showToast("Failed to fetch conference data", "error");
      });
  }

  loadData();

  // --- TOAST NOTIFICATIONS ---
  function showToast(message, type = "success") {
    const toast = document.getElementById('alert-toast');
    const toastIcon = document.getElementById('alert-toast-icon');
    const toastText = document.getElementById('alert-toast-text');

    toast.className = `alert-toast alert-${type}`;
    toastText.textContent = message;
    
    if (type === "success") {
      toastIcon.className = "fa-solid fa-circle-check";
    } else {
      toastIcon.className = "fa-solid fa-circle-exclamation";
    }

    toast.style.display = "flex";

    // Auto-hide toast after 4 seconds
    setTimeout(() => {
      toast.style.display = "none";
    }, 4000);
  }

  // --- GENERAL SETTINGS ---
  function populateGeneralForm(general) {
    if (!general) return;
    document.getElementById('conf-title').value = general.title || '';
    document.getElementById('conf-acronym').value = general.acronym || '';
    document.getElementById('conf-dates').value = general.dates || '';
    document.getElementById('conf-venue').value = general.venue || '';
    document.getElementById('conf-countdown').value = general.countdownDate || '';
    document.getElementById('conf-submission').value = general.submissionUrl || '';
    document.getElementById('conf-email').value = general.contactEmail || '';
    document.getElementById('conf-phone').value = general.contactPhone || '';
    document.getElementById('conf-about').value = general.aboutText || '';
  }

  document.getElementById('general-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const payload = {
      title: document.getElementById('conf-title').value,
      acronym: document.getElementById('conf-acronym').value,
      dates: document.getElementById('conf-dates').value,
      venue: document.getElementById('conf-venue').value,
      countdownDate: document.getElementById('conf-countdown').value,
      submissionUrl: document.getElementById('conf-submission').value,
      contactEmail: document.getElementById('conf-email').value,
      contactPhone: document.getElementById('conf-phone').value,
      aboutText: document.getElementById('conf-about').value
    };

    fetch('/api/admin/general', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(res => {
      if (!res.ok) throw new Error("Failed to save changes");
      return res.json();
    })
    .then(data => {
      if (data.success) {
        showToast("General settings saved successfully!");
        dbContent.general = data.general;
      }
    })
    .catch(err => {
      console.error(err);
      showToast("Error saving general settings", "error");
    });
  });

  // --- CHANGE PASSWORD ---
  document.getElementById('password-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (newPassword !== confirmPassword) {
      showToast("New passwords do not match", "error");
      return;
    }

    fetch('/api/admin/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword })
    })
    .then(res => {
      if (!res.ok) return res.json().then(d => { throw new Error(d.error || "Failed to update password") });
      return res.json();
    })
    .then(data => {
      if (data.success) {
        showToast("Password updated successfully!");
        document.getElementById('password-form').reset();
      }
    })
    .catch(err => {
      console.error(err);
      showToast(err.message || "Error updating password", "error");
    });
  });

  // --- IMPORTANT DATES CRUD ---
  function populateDatesTable(dates) {
    const tbody = document.getElementById('admin-dates-table');
    tbody.innerHTML = '';
    if (!dates || dates.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">No date entries configured.</td></tr>';
      return;
    }
    dates.forEach(d => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${d.event}</strong></td>
        <td>${d.date}</td>
        <td><span class="badge" style="background: ${d.passed ? '#ef4444' : '#10b981'}; color: #fff; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.75rem;">${d.passed ? 'Deadline Passed' : 'Active'}</span></td>
        <td class="admin-table-actions">
          <button class="btn-icon btn-edit" onclick="editDateItem('${d.id}')"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn-icon btn-delete" onclick="deleteDateItem('${d.id}')"><i class="fa-solid fa-trash"></i></button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  window.editDateItem = function(id) {
    const item = dbContent.importantDates.find(d => d.id === id);
    if (!item) return;
    document.getElementById('date-id').value = item.id;
    document.getElementById('date-event').value = item.event;
    document.getElementById('date-value').value = item.date;
    document.getElementById('date-passed').checked = item.passed;
    
    document.getElementById('date-modal-title').textContent = "Edit Date Entry";
    document.getElementById('date-modal').style.display = "flex";
  };

  window.deleteDateItem = function(id) {
    if (!confirm("Are you sure you want to delete this date entry?")) return;
    fetch(`/api/admin/dates/${id}`, { method: 'DELETE' })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          showToast("Date entry deleted successfully");
          loadData();
        }
      })
      .catch(err => {
        console.error(err);
        showToast("Error deleting date entry", "error");
      });
  };

  document.getElementById('date-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('date-id').value;
    const event = document.getElementById('date-event').value;
    const date = document.getElementById('date-value').value;
    const passed = document.getElementById('date-passed').checked;

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/admin/dates/${id}` : '/api/admin/dates';

    fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, date, passed })
    })
    .then(res => {
      if (!res.ok) throw new Error("Failed to save date entry");
      return res.json();
    })
    .then(() => {
      showToast(id ? "Date entry updated" : "Date entry added");
      closeModal('date');
      loadData();
    })
    .catch(err => {
      console.error(err);
      showToast("Error saving date entry", "error");
    });
  });


  // --- TECHNICAL TRACKS CRUD ---
  function populateTracksTable(tracks) {
    const tbody = document.getElementById('admin-tracks-table');
    tbody.innerHTML = '';
    if (!tracks || tracks.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" style="text-align: center;">No tracks configured.</td></tr>';
      return;
    }
    tracks.forEach(t => {
      const topicsStr = t.topics.join(', ');
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${t.title}</strong></td>
        <td><span style="font-size: 0.9rem; color: var(--text-secondary);">${topicsStr}</span></td>
        <td class="admin-table-actions">
          <button class="btn-icon btn-edit" onclick="editTrackItem('${t.id}')"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn-icon btn-delete" onclick="deleteTrackItem('${t.id}')"><i class="fa-solid fa-trash"></i></button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  window.editTrackItem = function(id) {
    const track = dbContent.tracks.find(t => t.id === id);
    if (!track) return;
    document.getElementById('track-id').value = track.id;
    document.getElementById('track-title').value = track.title;
    document.getElementById('track-topics').value = track.topics.join(', ');

    document.getElementById('track-modal-title').textContent = "Edit Track";
    document.getElementById('track-modal').style.display = "flex";
  };

  window.deleteTrackItem = function(id) {
    if (!confirm("Are you sure you want to delete this track?")) return;
    fetch(`/api/admin/tracks/${id}`, { method: 'DELETE' })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          showToast("Track deleted successfully");
          loadData();
        }
      })
      .catch(err => {
        console.error(err);
        showToast("Error deleting track", "error");
      });
  };

  document.getElementById('track-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('track-id').value;
    const title = document.getElementById('track-title').value;
    const topicsStr = document.getElementById('track-topics').value;

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/admin/tracks/${id}` : '/api/admin/tracks';

    fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, topics: topicsStr })
    })
    .then(res => {
      if (!res.ok) throw new Error("Failed to save track");
      return res.json();
    })
    .then(() => {
      showToast(id ? "Track updated successfully" : "Track added successfully");
      closeModal('track');
      loadData();
    })
    .catch(err => {
      console.error(err);
      showToast("Error saving track", "error");
    });
  });


  // --- COMMITTEE MEMBERS CRUD ---
  function populateCommitteeTable(committee) {
    const tbody = document.getElementById('admin-committee-table');
    tbody.innerHTML = '';
    if (!committee || committee.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No committee members configured.</td></tr>';
      return;
    }
    committee.forEach(m => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${m.name}</strong></td>
        <td>${m.role}</td>
        <td>${m.affiliation}</td>
        <td><span class="badge" style="background: rgba(0, 90, 156, 0.1); border: 1px solid var(--surface-border); padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.8rem;">${m.category}</span></td>
        <td class="admin-table-actions">
          <button class="btn-icon btn-edit" onclick="editCommitteeItem('${m.id}')"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn-icon btn-delete" onclick="deleteCommitteeItem('${m.id}')"><i class="fa-solid fa-trash"></i></button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  window.editCommitteeItem = function(id) {
    const member = dbContent.committee.find(m => m.id === id);
    if (!member) return;
    document.getElementById('committee-id').value = member.id;
    document.getElementById('committee-name').value = member.name;
    document.getElementById('committee-role').value = member.role;
    document.getElementById('committee-affiliation').value = member.affiliation;
    document.getElementById('committee-category').value = member.category;

    document.getElementById('committee-modal-title').textContent = "Edit Committee Member";
    document.getElementById('committee-modal').style.display = "flex";
  };

  window.deleteCommitteeItem = function(id) {
    if (!confirm("Are you sure you want to delete this committee member?")) return;
    fetch(`/api/admin/committee/${id}`, { method: 'DELETE' })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          showToast("Committee member deleted");
          loadData();
        }
      })
      .catch(err => {
        console.error(err);
        showToast("Error deleting committee member", "error");
      });
  };

  document.getElementById('committee-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('committee-id').value;
    const name = document.getElementById('committee-name').value;
    const role = document.getElementById('committee-role').value;
    const affiliation = document.getElementById('committee-affiliation').value;
    const category = document.getElementById('committee-category').value;

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/admin/committee/${id}` : '/api/admin/committee';

    fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, role, affiliation, category })
    })
    .then(res => {
      if (!res.ok) throw new Error("Failed to save member");
      return res.json();
    })
    .then(() => {
      showToast(id ? "Committee member updated" : "Committee member added");
      closeModal('committee');
      loadData();
    })
    .catch(err => {
      console.error(err);
      showToast("Error saving committee member", "error");
    });
  });


  // --- REGISTRATION FEES CRUD ---
  function populateRegistrationTable(regList) {
    const tbody = document.getElementById('admin-registration-table');
    tbody.innerHTML = '';
    if (!regList || regList.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">No registration categories configured.</td></tr>';
      return;
    }
    regList.forEach(r => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${r.category}</strong></td>
        <td>${r.national}</td>
        <td>${r.international}</td>
        <td class="admin-table-actions">
          <button class="btn-icon btn-edit" onclick="editRegistrationItem('${r.id}')"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn-icon btn-delete" onclick="deleteRegistrationItem('${r.id}')"><i class="fa-solid fa-trash"></i></button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  window.editRegistrationItem = function(id) {
    const fee = dbContent.registration.find(r => r.id === id);
    if (!fee) return;
    document.getElementById('registration-id').value = fee.id;
    document.getElementById('registration-category').value = fee.category;
    document.getElementById('registration-national').value = fee.national;
    document.getElementById('registration-international').value = fee.international;

    document.getElementById('registration-modal-title').textContent = "Edit Registration Fee";
    document.getElementById('registration-modal').style.display = "flex";
  };

  window.deleteRegistrationItem = function(id) {
    if (!confirm("Are you sure you want to delete this category?")) return;
    fetch(`/api/admin/registration/${id}`, { method: 'DELETE' })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          showToast("Category deleted successfully");
          loadData();
        }
      })
      .catch(err => {
        console.error(err);
        showToast("Error deleting category", "error");
      });
  };

  document.getElementById('registration-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('registration-id').value;
    const category = document.getElementById('registration-category').value;
    const national = document.getElementById('registration-national').value;
    const international = document.getElementById('registration-international').value;

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/admin/registration/${id}` : '/api/admin/registration';

    fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, national, international })
    })
    .then(res => {
      if (!res.ok) throw new Error("Failed to save fee details");
      return res.json();
    })
    .then(() => {
      showToast(id ? "Registration category updated" : "Registration category added");
      closeModal('registration');
      loadData();
    })
    .catch(err => {
      console.error(err);
      showToast("Error saving registration details", "error");
    });
  });


  // --- SPEAKERS CRUD (Supporting image multipart uploads) ---
  function populateSpeakersTable(speakers) {
    const tbody = document.getElementById('admin-speakers-table');
    tbody.innerHTML = '';
    if (!speakers || speakers.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No speakers configured.</td></tr>';
      return;
    }
    speakers.forEach(s => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><img src="${s.image}" style="width: 45px; height: 45px; border-radius: 50%; object-fit: cover;" onerror="this.src='/uploads/speaker_placeholder.jpg'"></td>
        <td><strong>${s.name}</strong></td>
        <td>${s.affiliation}</td>
        <td><span style="font-size: 0.85rem; color: var(--text-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${s.bio}</span></td>
        <td class="admin-table-actions">
          <button class="btn-icon btn-edit" onclick="editSpeakerItem('${s.id}')"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn-icon btn-delete" onclick="deleteSpeakerItem('${s.id}')"><i class="fa-solid fa-trash"></i></button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  window.editSpeakerItem = function(id) {
    const speaker = dbContent.speakers.find(s => s.id === id);
    if (!speaker) return;
    document.getElementById('speaker-id').value = speaker.id;
    document.getElementById('speaker-name').value = speaker.name;
    document.getElementById('speaker-affiliation').value = speaker.affiliation;
    document.getElementById('speaker-bio').value = speaker.bio;
    document.getElementById('speaker-image').value = ''; // Reset file input

    document.getElementById('speaker-modal-title').textContent = "Edit Keynote Speaker";
    document.getElementById('speaker-modal').style.display = "flex";
  };

  window.deleteSpeakerItem = function(id) {
    if (!confirm("Are you sure you want to delete this keynote speaker?")) return;
    fetch(`/api/admin/speakers/${id}`, { method: 'DELETE' })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          showToast("Speaker deleted successfully");
          loadData();
        }
      })
      .catch(err => {
        console.error(err);
        showToast("Error deleting speaker", "error");
      });
  };

  document.getElementById('speaker-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('speaker-id').value;
    const name = document.getElementById('speaker-name').value;
    const affiliation = document.getElementById('speaker-affiliation').value;
    const bio = document.getElementById('speaker-bio').value;
    const imageFileInput = document.getElementById('speaker-image');

    const formData = new FormData();
    formData.append('name', name);
    formData.append('affiliation', affiliation);
    formData.append('bio', bio);
    if (imageFileInput.files.length > 0) {
      formData.append('imageFile', imageFileInput.files[0]);
    }

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/admin/speakers/${id}` : '/api/admin/speakers';

    fetch(url, {
      method,
      body: formData // Sends as multipart/form-data for file uploads
    })
    .then(res => {
      if (!res.ok) throw new Error("Failed to save speaker details");
      return res.json();
    })
    .then(() => {
      showToast(id ? "Speaker details updated" : "Speaker added successfully");
      closeModal('speaker');
      loadData();
    })
    .catch(err => {
      console.error(err);
      showToast("Error saving speaker", "error");
    });
  });


  // --- MODAL TRIGGERS ---
  window.openAddModal = function(type) {
    // Clear forms when adding new items
    const form = document.getElementById(`${type}-form`);
    if (form) form.reset();
    
    const hiddenId = document.getElementById(`${type}-id`);
    if (hiddenId) hiddenId.value = '';

    document.getElementById(`${type}-modal-title`).textContent = `Add New ${type.charAt(0).toUpperCase() + type.slice(1)}`;
    document.getElementById(`${type}-modal`).style.display = "flex";
  };

  window.closeModal = function(type) {
    document.getElementById(`${type}-modal`).style.display = "none";
  };
});
