/* ===== SAKITO HOMES ADMIN DASHBOARD ===== */

const Admin = (() => {
  const API = '/api';
  let token = localStorage.getItem('adminToken') || '';
  let allListings = [];
  let allBookings = [];
  let allImages = [];
  let siteContent = {};
  let currentSection = 'overview';
  let imagePickerTarget = null;
  let editingPropertyId = null;
  let editingTestimonialId = null;
  let pendingFiles = [];
  let existingKeepImages = [];
  let bookingFilter = 'all';
  let currentRating = 5;

  // ===== API HELPERS =====
  async function apiGet(path) {
    const r = await fetch(`${API}${path}`, { headers: authHeaders() });
    if (!r.ok) throw new Error((await r.json()).error || 'Request failed');
    return r.json();
  }

  async function apiPost(path, data, isForm = false) {
    const opts = { method: 'POST', headers: authHeaders() };
    if (isForm) { opts.body = data; }
    else { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(data); }
    const r = await fetch(`${API}${path}`, opts);
    if (!r.ok) throw new Error((await r.json()).error || 'Request failed');
    return r.json();
  }

  async function apiPut(path, data, isForm = false) {
    const opts = { method: 'PUT', headers: authHeaders() };
    if (isForm) { opts.body = data; }
    else { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(data); }
    const r = await fetch(`${API}${path}`, opts);
    if (!r.ok) throw new Error((await r.json()).error || 'Request failed');
    return r.json();
  }

  async function apiDelete(path) {
    const r = await fetch(`${API}${path}`, { method: 'DELETE', headers: authHeaders() });
    if (!r.ok) throw new Error((await r.json()).error || 'Request failed');
    return r.json();
  }

  function authHeaders() {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  // ===== TOAST =====
  function toast(msg, type = 'success') {
    const icons = { success: 'fa-check-circle', error: 'fa-times-circle', warning: 'fa-exclamation-triangle', info: 'fa-info-circle' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `
      <i class="fas ${icons[type] || icons.success} toast-icon"></i>
      <span class="toast-msg">${msg}</span>
      <button class="toast-close" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button>`;
    document.getElementById('toastContainer').appendChild(el);
    setTimeout(() => { el.classList.add('hiding'); setTimeout(() => el.remove(), 300); }, 3500);
  }

  // ===== CONFIRM DIALOG =====
  function confirm(msg, title = 'Confirm Delete') {
    return new Promise(resolve => {
      const dialog = document.getElementById('confirmDialog');
      document.getElementById('confirmTitle').innerHTML = `<i class="fas fa-exclamation-triangle"></i> ${title}`;
      document.getElementById('confirmMessage').textContent = msg;
      dialog.classList.add('open');
      const ok = document.getElementById('confirmOk');
      const cancel = document.getElementById('confirmCancel');
      const close = () => { dialog.classList.remove('open'); ok.onclick = null; cancel.onclick = null; };
      ok.onclick = () => { close(); resolve(true); };
      cancel.onclick = () => { close(); resolve(false); };
    });
  }

  // ===== AUTH =====
  async function login(username, password) {
    const btn = document.getElementById('loginBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="loading"></span>';
    try {
      const data = await apiPost('/auth/login', { username, password });
      token = data.token;
      localStorage.setItem('adminToken', token);
      document.getElementById('loginScreen').classList.add('hidden');
      document.getElementById('dashboard').classList.remove('hidden');
      await init();
    } catch (e) {
      const err = document.getElementById('loginError');
      err.textContent = 'Invalid username or password.';
      err.classList.remove('hidden');
      btn.disabled = false;
      btn.innerHTML = '<span>Sign In</span><i class="fas fa-arrow-right"></i>';
    }
  }

  async function logout() {
    try { await apiPost('/auth/logout', {}); } catch {}
    token = '';
    localStorage.removeItem('adminToken');
    document.getElementById('dashboard').classList.add('hidden');
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('loginError').classList.add('hidden');
    document.getElementById('loginPass').value = '';
  }

  // ===== INIT =====
  async function init() {
    document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    await Promise.all([loadListings(), loadBookings(), loadContent(), loadImages()]);
    setupEventListeners();
    renderOverview();
  }

  // ===== LOAD DATA =====
  async function loadListings() {
    try {
      allListings = await apiGet('/listings');
      document.getElementById('propCount').textContent = allListings.length;
      document.getElementById('statProps').textContent = allListings.length;
    } catch (e) { toast('Failed to load properties', 'error'); }
  }

  async function loadBookings() {
    try {
      allBookings = await apiGet('/bookings');
      const pending = allBookings.filter(b => b.status === 'pending').length;
      document.getElementById('bookingCount').textContent = pending || '';
      document.getElementById('statBookings').textContent = allBookings.length;
      document.getElementById('statPending').textContent = pending;
    } catch (e) { toast('Failed to load bookings', 'error'); }
  }

  async function loadContent() {
    try {
      siteContent = await apiGet('/content');
    } catch (e) { toast('Failed to load content', 'error'); }
  }

  async function loadImages() {
    try {
      allImages = await apiGet('/images');
      document.getElementById('statImages').textContent = allImages.length;
    } catch (e) { allImages = []; }
  }

  // ===== NAVIGATION =====
  function showSection(name) {
    currentSection = name;
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => {
      l.classList.toggle('active', l.dataset.section === name);
    });
    const sec = document.getElementById(`section-${name}`);
    if (sec) sec.classList.add('active');
    const titles = { overview: 'Overview', properties: 'Properties', content: 'Website Content', bookings: 'Bookings', media: 'Media Library', settings: 'Settings' };
    document.getElementById('pageTitle').textContent = titles[name] || name;
    closeSidebar();
    if (name === 'properties') renderProperties();
    if (name === 'content') populateContentForms();
    if (name === 'bookings') renderBookings();
    if (name === 'media') renderMedia();
    if (name === 'settings') populateSettings();
  }

  // ===== OVERVIEW =====
  function renderOverview() {
    // Recent bookings
    const container = document.getElementById('recentBookingsList');
    const recent = allBookings.slice(0, 5);
    if (recent.length === 0) {
      container.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>No bookings yet</p></div>';
    } else {
      container.innerHTML = recent.map(b => `
        <div class="recent-booking-item">
          <div class="rb-avatar">${(b.guestName || b.name || '?')[0].toUpperCase()}</div>
          <div class="rb-body">
            <div class="rb-name">${b.guestName || b.name || 'Guest'}</div>
            <div class="rb-prop">${b.propertyName || 'Property #' + b.propertyId}</div>
          </div>
          <span class="status-badge ${b.status}">${b.status}</span>
          <div class="rb-date">${formatDate(b.createdAt)}</div>
        </div>`).join('');
    }

    // Featured properties
    const featured = allListings.filter(l => l.featured).slice(0, 8);
    const fpContainer = document.getElementById('featuredPropsList');
    if (featured.length === 0) {
      fpContainer.innerHTML = '<p style="padding:16px;color:var(--text-muted);font-size:.875rem">No featured properties yet.</p>';
    } else {
      fpContainer.innerHTML = featured.map(l => `
        <div class="featured-prop-card">
          <img src="${l.image}" alt="${l.name}" loading="lazy">
          <div class="featured-prop-info">
            <h4>${l.name}</h4>
            <p>KES ${l.priceNight.toLocaleString()}/night</p>
          </div>
        </div>`).join('');
    }
  }

  // ===== PROPERTIES =====
  function renderProperties() {
    const search = (document.getElementById('propSearch')?.value || '').toLowerCase();
    const typeF = document.getElementById('propTypeFilter')?.value || '';
    const statusF = document.getElementById('propStatusFilter')?.value || '';
    let list = allListings.filter(l => {
      const matchS = !search || l.name.toLowerCase().includes(search) || l.location.toLowerCase().includes(search);
      const matchT = !typeF || l.type === typeF;
      const matchSt = !statusF || l.status === statusF;
      return matchS && matchT && matchSt;
    });

    const grid = document.getElementById('propertiesGrid');
    if (list.length === 0) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><i class="fas fa-building"></i><p>No properties found</p></div>';
      return;
    }

    grid.innerHTML = list.map(l => `
      <div class="admin-prop-card">
        <div class="admin-prop-img">
          <img src="${l.image}" alt="${l.name}" loading="lazy">
          <span class="prop-status-badge ${l.status || 'active'}">${l.status || 'active'}</span>
          <div class="prop-badges">
            ${l.featured ? '<span class="prop-badge-featured">Featured</span>' : ''}
            ${l.new ? '<span class="prop-badge-new">New</span>' : ''}
          </div>
        </div>
        <div class="admin-prop-body">
          <h3>${l.name}</h3>
          <div class="admin-prop-location"><i class="fas fa-location-dot"></i> ${l.location}</div>
          <div class="admin-prop-meta">
            <span><i class="fas fa-bed"></i> ${l.beds}</span>
            <span><i class="fas fa-shower"></i> ${l.baths}</span>
            <span><i class="fas fa-users"></i> ${l.guests}</span>
            <span><i class="fas fa-star" style="color:#f59e0b"></i> ${l.rating}</span>
          </div>
          <div class="admin-prop-price">KES ${l.priceNight.toLocaleString()}/night</div>
          <div class="admin-prop-actions">
            <a href="../listing-detail.html?id=${l.id}" target="_blank" class="btn btn-outline btn-sm" style="flex:1">
              <i class="fas fa-eye"></i> View
            </a>
            <button class="btn btn-outline btn-sm" style="flex:1" onclick="Admin.openPropertyModal(${l.id})">
              <i class="fas fa-pen"></i> Edit
            </button>
            <button class="btn-icon-sm danger" onclick="Admin.deleteProperty(${l.id})">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      </div>`).join('');
  }

  function openPropertyModal(id = null) {
    editingPropertyId = id;
    pendingFiles = [];
    existingKeepImages = [];
    const modal = document.getElementById('propertyModal');
    document.getElementById('propModalTitle').innerHTML = id
      ? '<i class="fas fa-pen"></i> Edit Property'
      : '<i class="fas fa-building"></i> Add Property';
    document.getElementById('propId').value = id || '';
    document.getElementById('propImagePreviews').innerHTML = '';
    document.getElementById('existingImages').innerHTML = '';
    document.getElementById('propMainImagePreview').classList.add('hidden');

    // Switch to basic tab
    switchFormTab('basic');

    if (id) {
      const l = allListings.find(p => p.id === id);
      if (!l) return;
      document.getElementById('propName').value = l.name || '';
      document.getElementById('propLocation').value = l.location || '';
      document.getElementById('propArea').value = l.area || '';
      document.getElementById('propType').value = l.type || '';
      document.getElementById('propGuests').value = l.guests || 2;
      document.getElementById('propBeds').value = l.beds || 1;
      document.getElementById('propBaths').value = l.baths || 1;
      document.getElementById('propStatus').value = l.status || 'active';
      document.getElementById('propRating').value = l.rating || 4.5;
      document.getElementById('propFeatured').checked = !!l.featured;
      document.getElementById('propNew').checked = !!l.new;
      document.getElementById('propPriceNight').value = l.priceNight || '';
      document.getElementById('propPriceWeek').value = l.priceWeek || '';
      document.getElementById('propPriceMonth').value = l.priceMonth || '';
      document.getElementById('propPriceYear').value = l.priceYear || '';
      document.getElementById('propDescription').value = l.description || '';
      document.getElementById('propMainImage').value = l.image || '';
      if (l.image) {
        const prev = document.getElementById('propMainImagePreview');
        prev.src = l.image;
        prev.classList.remove('hidden');
      }

      // Amenities
      document.querySelectorAll('#amenitiesGrid .amenity-check input').forEach(cb => {
        cb.checked = (l.amenities || []).includes(cb.value);
      });

      // Existing images
      existingKeepImages = [...(l.images || [])];
      renderExistingImages();
    } else {
      document.getElementById('propertyForm').reset();
      document.querySelectorAll('#amenitiesGrid .amenity-check input').forEach(cb => cb.checked = false);
    }

    modal.classList.add('open');
  }

  function renderExistingImages() {
    const container = document.getElementById('existingImages');
    container.innerHTML = existingKeepImages.length
      ? `<p style="font-size:.8rem;color:var(--text-muted);margin-bottom:8px;width:100%">Existing images (click × to remove):</p>
        ${existingKeepImages.map((url, i) => `
          <div class="existing-img-thumb">
            <img src="${url}" loading="lazy">
            <button type="button" class="preview-remove" onclick="Admin.removeExistingImage(${i})">×</button>
          </div>`).join('')}`
      : '';
  }

  function removeExistingImage(idx) {
    existingKeepImages.splice(idx, 1);
    renderExistingImages();
  }

  function closePropertyModal() {
    document.getElementById('propertyModal').classList.remove('open');
    editingPropertyId = null;
    pendingFiles = [];
  }

  async function saveProperty(e) {
    e.preventDefault();
    const submitBtn = document.getElementById('propSubmitBtn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="loading"></span> Saving...';

    try {
      const amenities = [...document.querySelectorAll('#amenitiesGrid .amenity-check input:checked')].map(c => c.value);
      const data = {
        name: document.getElementById('propName').value,
        location: document.getElementById('propLocation').value,
        area: document.getElementById('propArea').value,
        type: document.getElementById('propType').value,
        guests: document.getElementById('propGuests').value,
        beds: document.getElementById('propBeds').value,
        baths: document.getElementById('propBaths').value,
        status: document.getElementById('propStatus').value,
        rating: document.getElementById('propRating').value,
        featured: document.getElementById('propFeatured').checked,
        new: document.getElementById('propNew').checked,
        priceNight: document.getElementById('propPriceNight').value,
        priceWeek: document.getElementById('propPriceWeek').value,
        priceMonth: document.getElementById('propPriceMonth').value,
        priceYear: document.getElementById('propPriceYear').value,
        description: document.getElementById('propDescription').value,
        image: document.getElementById('propMainImage').value,
        amenities,
        keepImages: existingKeepImages
      };

      const fd = new FormData();
      fd.append('data', JSON.stringify(data));
      pendingFiles.forEach(f => fd.append('images', f));

      if (editingPropertyId) {
        await fetch(`${API}/listings/${editingPropertyId}`, { method: 'PUT', headers: authHeaders(), body: fd });
      } else {
        await fetch(`${API}/listings`, { method: 'POST', headers: authHeaders(), body: fd });
      }

      toast(editingPropertyId ? 'Property updated!' : 'Property added!', 'success');
      closePropertyModal();
      await loadListings();
      renderProperties();
      renderOverview();
    } catch (e) {
      toast('Failed to save: ' + e.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fas fa-save"></i> Save Property';
    }
  }

  async function deleteProperty(id) {
    const prop = allListings.find(l => l.id === id);
    const ok = await confirm(`Delete "${prop?.name}"? This cannot be undone.`);
    if (!ok) return;
    try {
      await apiDelete(`/listings/${id}`);
      toast('Property deleted', 'success');
      await loadListings();
      renderProperties();
      renderOverview();
    } catch (e) { toast('Failed to delete: ' + e.message, 'error'); }
  }

  function switchFormTab(tab) {
    document.querySelectorAll('.form-tab-pane').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('[data-ftab]').forEach(b => b.classList.remove('active'));
    document.getElementById(`ftab-${tab}`)?.classList.add('active');
    document.querySelector(`[data-ftab="${tab}"]`)?.classList.add('active');
  }

  // ===== CONTENT =====
  function populateContentForms() {
    const c = siteContent;
    if (!c) return;

    // Hero
    if (c.hero) {
      setVal('heroTitle', c.hero.title);
      setVal('heroSubtitle', c.hero.subtitle);
      setVal('heroCta', c.hero.ctaText);
      setVal('heroCtaLink', c.hero.ctaLink);
      setVal('heroImage', c.hero.image);
      if (c.hero.image) {
        const prev = document.getElementById('heroImagePreview');
        prev.src = c.hero.image;
        prev.classList.remove('hidden');
      }
    }

    // Stats
    const statsEditor = document.getElementById('statsEditor');
    const stats = c.stats || [];
    statsEditor.innerHTML = stats.map((s, i) => `
      <div class="stat-editor-card">
        <h4>Stat ${i + 1}</h4>
        <div class="form-group"><label>Value</label>
          <input type="text" id="statVal${i}" value="${s.value || ''}"></div>
        <div class="form-group"><label>Suffix (e.g. +, %)</label>
          <input type="text" id="statSfx${i}" value="${s.suffix || ''}"></div>
        <div class="form-group"><label>Label</label>
          <input type="text" id="statLbl${i}" value="${s.label || ''}"></div>
      </div>`).join('');

    // Testimonials
    renderTestimonials();

    // Contact
    if (c.contact) {
      setVal('contactPhone', c.contact.phone);
      setVal('contactWhatsapp', c.contact.whatsapp);
      setVal('contactEmail', c.contact.email);
      setVal('contactAddress', c.contact.address);
    }
  }

  function renderTestimonials() {
    const t = siteContent.testimonials || [];
    const container = document.getElementById('testimonialsEditor');
    if (t.length === 0) {
      container.innerHTML = '<div class="empty-state" style="padding:24px"><i class="fas fa-comment"></i><p>No testimonials yet</p></div>';
      return;
    }
    container.innerHTML = t.map(item => `
      <div class="testimonial-item">
        <div class="test-avatar">${item.name[0]}</div>
        <div class="test-body">
          <div class="test-name">${item.name}</div>
          <div class="test-role">${item.role || ''}</div>
          <div class="test-text">${item.text}</div>
          <div class="test-stars">${'★'.repeat(item.rating || 5)}</div>
        </div>
        <div class="test-actions">
          <button class="btn-icon-sm" onclick="Admin.openTestimonialModal(${item.id})">
            <i class="fas fa-pen"></i>
          </button>
          <button class="btn-icon-sm danger" onclick="Admin.deleteTestimonial(${item.id})">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>`).join('');
  }

  async function saveHero(e) {
    e.preventDefault();
    try {
      const hero = {
        title: getVal('heroTitle'),
        subtitle: getVal('heroSubtitle'),
        ctaText: getVal('heroCta'),
        ctaLink: getVal('heroCtaLink'),
        image: getVal('heroImage')
      };
      await apiPut('/content', { hero });
      siteContent = { ...siteContent, hero };
      toast('Hero section saved!', 'success');
    } catch (e) { toast('Failed to save: ' + e.message, 'error'); }
  }

  async function saveStats(e) {
    e.preventDefault();
    try {
      const stats = (siteContent.stats || []).map((_, i) => ({
        value: getVal(`statVal${i}`),
        suffix: getVal(`statSfx${i}`),
        label: getVal(`statLbl${i}`)
      }));
      await apiPut('/content', { stats });
      siteContent = { ...siteContent, stats };
      toast('Stats saved!', 'success');
    } catch (e) { toast('Failed to save: ' + e.message, 'error'); }
  }

  async function saveContact(e) {
    e.preventDefault();
    try {
      const contact = {
        phone: getVal('contactPhone'),
        whatsapp: getVal('contactWhatsapp'),
        email: getVal('contactEmail'),
        address: getVal('contactAddress')
      };
      await apiPut('/content', { contact });
      siteContent = { ...siteContent, contact };
      toast('Contact info saved!', 'success');
    } catch (e) { toast('Failed to save: ' + e.message, 'error'); }
  }

  // Testimonials
  function openTestimonialModal(id = null) {
    editingTestimonialId = id;
    const modal = document.getElementById('testimonialModal');
    document.getElementById('testModalTitle').innerHTML = id
      ? '<i class="fas fa-pen"></i> Edit Testimonial'
      : '<i class="fas fa-quote-left"></i> Add Testimonial';
    document.getElementById('testId').value = id || '';

    if (id) {
      const t = (siteContent.testimonials || []).find(x => x.id === id);
      if (t) {
        setVal('testName', t.name);
        setVal('testRole', t.role);
        setVal('testText', t.text);
        currentRating = t.rating || 5;
      }
    } else {
      document.getElementById('testimonialForm').reset();
      currentRating = 5;
    }
    updateStarUI(currentRating);
    modal.classList.add('open');
  }

  function closeTestimonialModal() {
    document.getElementById('testimonialModal').classList.remove('open');
  }

  async function saveTestimonial(e) {
    e.preventDefault();
    try {
      const testimonials = [...(siteContent.testimonials || [])];
      const item = {
        id: editingTestimonialId || Date.now(),
        name: getVal('testName'),
        role: getVal('testRole'),
        text: getVal('testText'),
        rating: currentRating,
        avatar: ''
      };
      if (editingTestimonialId) {
        const idx = testimonials.findIndex(t => t.id === editingTestimonialId);
        if (idx >= 0) testimonials[idx] = item;
      } else {
        testimonials.push(item);
      }
      await apiPut('/content', { testimonials });
      siteContent = { ...siteContent, testimonials };
      renderTestimonials();
      closeTestimonialModal();
      toast('Testimonial saved!', 'success');
    } catch (e) { toast('Failed to save: ' + e.message, 'error'); }
  }

  async function deleteTestimonial(id) {
    const ok = await confirm('Remove this testimonial?');
    if (!ok) return;
    const testimonials = (siteContent.testimonials || []).filter(t => t.id !== id);
    await apiPut('/content', { testimonials });
    siteContent = { ...siteContent, testimonials };
    renderTestimonials();
    toast('Testimonial removed', 'success');
  }

  function updateStarUI(val) {
    document.querySelectorAll('#starRatingInput .star').forEach(s => {
      s.classList.toggle('lit', +s.dataset.val <= val);
    });
    document.getElementById('testRating').value = val;
  }

  // ===== BOOKINGS =====
  function renderBookings() {
    const filtered = bookingFilter === 'all' ? allBookings : allBookings.filter(b => b.status === bookingFilter);
    const total = allBookings.length;
    const pending = allBookings.filter(b => b.status === 'pending').length;
    const confirmed = allBookings.filter(b => b.status === 'confirmed').length;
    document.getElementById('bstatAll').textContent = `All: ${total}`;
    document.getElementById('bstatPending').textContent = `Pending: ${pending}`;
    document.getElementById('bstatConfirmed').textContent = `Confirmed: ${confirmed}`;

    const tbody = document.getElementById('bookingsBody');
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-row"><i class="fas fa-inbox"></i><br>No bookings found</td></tr>';
      return;
    }
    tbody.innerHTML = filtered.map(b => `
      <tr>
        <td><strong>${b.guestName || b.name || 'Guest'}</strong><br><small style="color:var(--text-muted)">${b.email || ''}</small></td>
        <td>${b.propertyName || `Property #${b.propertyId || '?'}`}</td>
        <td>${b.checkIn ? formatDate(b.checkIn) : '—'}</td>
        <td>${b.checkOut ? formatDate(b.checkOut) : '—'}</td>
        <td>${b.guests || 1}</td>
        <td><span class="status-badge ${b.status}">${b.status}</span></td>
        <td>${formatDate(b.createdAt)}</td>
        <td>
          <div style="display:flex;gap:4px;align-items:center">
            ${b.status === 'pending' ? `
              <button class="btn-icon-sm" title="Confirm" style="color:var(--success)" onclick="Admin.updateBookingStatus(${b.id},'confirmed')">
                <i class="fas fa-check"></i>
              </button>
              <button class="btn-icon-sm" title="Cancel" style="color:var(--danger)" onclick="Admin.updateBookingStatus(${b.id},'cancelled')">
                <i class="fas fa-ban"></i>
              </button>` : ''}
            <button class="btn-icon-sm danger" title="Delete" onclick="Admin.deleteBooking(${b.id})">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>`).join('');
  }

  async function updateBookingStatus(id, status) {
    try {
      await apiPut(`/bookings/${id}`, { status });
      const idx = allBookings.findIndex(b => b.id === id);
      if (idx >= 0) allBookings[idx].status = status;
      const pending = allBookings.filter(b => b.status === 'pending').length;
      document.getElementById('bookingCount').textContent = pending || '';
      document.getElementById('statPending').textContent = pending;
      renderBookings();
      renderOverview();
      toast(`Booking ${status}!`, 'success');
    } catch (e) { toast('Failed: ' + e.message, 'error'); }
  }

  async function deleteBooking(id) {
    const ok = await confirm('Delete this booking record?');
    if (!ok) return;
    try {
      await apiDelete(`/bookings/${id}`);
      allBookings = allBookings.filter(b => b.id !== id);
      renderBookings();
      renderOverview();
      document.getElementById('statBookings').textContent = allBookings.length;
      toast('Booking deleted', 'success');
    } catch (e) { toast('Failed: ' + e.message, 'error'); }
  }

  // ===== MEDIA =====
  function renderMedia(filter = '') {
    const imgs = filter
      ? allImages.filter(i => i.filename.toLowerCase().includes(filter.toLowerCase()))
      : allImages;
    document.getElementById('mediaCount').textContent = `${imgs.length} image${imgs.length !== 1 ? 's' : ''}`;
    const grid = document.getElementById('mediaGrid');
    if (imgs.length === 0) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><i class="fas fa-images"></i><p>No images yet. Upload some!</p></div>';
      return;
    }
    grid.innerHTML = imgs.map(img => `
      <div class="media-item">
        <img src="${img.url}" alt="${img.filename}" loading="lazy">
        <div class="media-item-info">
          <span class="media-item-name">${img.filename}</span>
          <div class="media-item-actions">
            <button class="btn-icon-sm" title="Copy URL" onclick="Admin.copyUrl('${img.url}')">
              <i class="fas fa-copy"></i>
            </button>
            <button class="btn-icon-sm danger" title="Delete" onclick="Admin.deleteImage('${img.filename}')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      </div>`).join('');
  }

  async function uploadMediaFiles(files) {
    if (!files || files.length === 0) return;
    const fd = new FormData();
    Array.from(files).forEach(f => fd.append('files', f));
    try {
      const zone = document.getElementById('uploadZone');
      zone.innerHTML = `<i class="fas fa-spinner fa-spin"></i><p>Uploading ${files.length} file(s)...</p>`;
      const res = await fetch(`${API}/upload`, { method: 'POST', headers: authHeaders(), body: fd });
      const data = await res.json();
      toast(`${data.urls?.length || 0} image(s) uploaded!`, 'success');
      await loadImages();
      renderMedia();
    } catch (e) {
      toast('Upload failed: ' + e.message, 'error');
    } finally {
      document.getElementById('uploadZone').innerHTML = `
        <i class="fas fa-cloud-upload-alt"></i>
        <h3>Drop images here</h3>
        <p>or click to browse files</p>
        <span class="upload-hint">Supports: JPG, PNG, GIF, WebP (max 8MB each)</span>
        <input type="file" id="mediaFileInput" accept="image/*" multiple hidden>`;
      document.getElementById('uploadZone').onclick = () => document.getElementById('mediaFileInput')?.click();
    }
  }

  async function deleteImage(filename) {
    const ok = await confirm(`Delete "${filename}"?`);
    if (!ok) return;
    try {
      await apiDelete(`/images/${filename}`);
      allImages = allImages.filter(i => i.filename !== filename);
      document.getElementById('statImages').textContent = allImages.length;
      renderMedia();
      toast('Image deleted', 'success');
    } catch (e) { toast('Failed: ' + e.message, 'error'); }
  }

  function copyUrl(url) {
    const full = window.location.origin + url;
    navigator.clipboard.writeText(full).then(() => toast('URL copied!', 'success')).catch(() => {
      const input = document.createElement('input');
      input.value = full;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      toast('URL copied!', 'success');
    });
  }

  // ===== IMAGE PICKER =====
  function pickImage(targetId) {
    imagePickerTarget = targetId;
    renderImagePicker();
    document.getElementById('imagePickerModal').classList.add('open');
  }

  function renderImagePicker(filter = '') {
    const imgs = filter ? allImages.filter(i => i.filename.toLowerCase().includes(filter)) : allImages;
    const grid = document.getElementById('imagePickerGrid');
    if (imgs.length === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:32px;color:var(--text-muted)"><i class="fas fa-images" style="font-size:2rem;display:block;margin-bottom:8px;opacity:.4"></i>No images. Upload some first.</div>';
      return;
    }
    grid.innerHTML = imgs.map(img => `
      <div class="picker-img" onclick="Admin.selectPickerImage('${img.url}')">
        <img src="${img.url}" alt="${img.filename}" loading="lazy">
      </div>`).join('');
  }

  function selectPickerImage(url) {
    if (imagePickerTarget) {
      const input = document.getElementById(imagePickerTarget);
      if (input) {
        input.value = url;
        input.dispatchEvent(new Event('input'));
      }
    }
    closeImagePicker();
  }

  function closeImagePicker() {
    document.getElementById('imagePickerModal').classList.remove('open');
    imagePickerTarget = null;
  }

  async function uploadPickerFiles(files) {
    if (!files || files.length === 0) return;
    const fd = new FormData();
    Array.from(files).forEach(f => fd.append('files', f));
    try {
      const res = await fetch(`${API}/upload`, { method: 'POST', headers: authHeaders(), body: fd });
      const data = await res.json();
      await loadImages();
      renderImagePicker();
      toast(`${data.urls?.length || 0} image(s) uploaded!`, 'success');
    } catch (e) { toast('Upload failed: ' + e.message, 'error'); }
  }

  // ===== SETTINGS =====
  function populateSettings() {
    const s = siteContent.site || {};
    setVal('siteName', s.name);
    setVal('siteTagline', s.tagline);
    if (s.logo) {
      document.getElementById('logoPreview').src = s.logo;
    }
  }

  async function saveSiteSettings(e) {
    e.preventDefault();
    try {
      const fd = new FormData();
      const updates = {
        site: {
          name: getVal('siteName'),
          tagline: getVal('siteTagline')
        }
      };
      const logoFile = document.getElementById('logoInput').files[0];
      if (logoFile) fd.append('logo', logoFile);
      fd.append('data', JSON.stringify(updates));
      const res = await fetch(`${API}/settings`, { method: 'PUT', headers: authHeaders(), body: fd });
      const data = await res.json();
      siteContent = data.data;
      if (siteContent.site?.logo) {
        document.getElementById('logoPreview').src = siteContent.site.logo;
      }
      toast('Settings saved!', 'success');
    } catch (e) { toast('Failed: ' + e.message, 'error'); }
  }

  async function changePassword(e) {
    e.preventDefault();
    const current = getVal('currentPw');
    const newPw = getVal('newPw');
    const confirm2 = getVal('confirmPw');
    if (newPw !== confirm2) { toast('Passwords do not match', 'error'); return; }
    try {
      await apiPost('/auth/change-password', { currentPassword: current, newPassword: newPw });
      document.getElementById('passwordForm').reset();
      toast('Password changed!', 'success');
    } catch (e) { toast('Failed: ' + e.message, 'error'); }
  }

  // ===== SIDEBAR =====
  function openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('show');
    document.body.style.overflow = '';
  }

  // ===== CONTENT TABS =====
  function switchContentTab(tab) {
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.ctab').forEach(b => b.classList.remove('active'));
    document.getElementById(`tab-${tab}`)?.classList.add('active');
    document.querySelector(`.ctab[data-tab="${tab}"]`)?.classList.add('active');
  }

  // ===== HELPERS =====
  function getVal(id) { return document.getElementById(id)?.value || ''; }
  function setVal(id, val) { const el = document.getElementById(id); if (el) el.value = val || ''; }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch { return dateStr; }
  }

  // ===== EVENT LISTENERS =====
  function setupEventListeners() {
    // Nav links
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        showSection(link.dataset.section);
      });
    });

    // Sidebar toggle
    document.getElementById('sidebarToggle')?.addEventListener('click', openSidebar);
    document.getElementById('sidebarClose')?.addEventListener('click', closeSidebar);
    document.getElementById('sidebarOverlay')?.addEventListener('click', closeSidebar);

    // Logout
    document.getElementById('logoutBtn')?.addEventListener('click', logout);

    // Add property
    document.getElementById('addPropertyBtn')?.addEventListener('click', () => openPropertyModal());

    // Property form submit
    document.getElementById('propertyForm')?.addEventListener('submit', saveProperty);

    // Property filter/search
    document.getElementById('propSearch')?.addEventListener('input', renderProperties);
    document.getElementById('propTypeFilter')?.addEventListener('change', renderProperties);
    document.getElementById('propStatusFilter')?.addEventListener('change', renderProperties);

    // Form tabs in property modal
    document.querySelectorAll('[data-ftab]').forEach(btn => {
      btn.addEventListener('click', () => switchFormTab(btn.dataset.ftab));
    });

    // Content tabs
    document.querySelectorAll('.ctab').forEach(btn => {
      btn.addEventListener('click', () => switchContentTab(btn.dataset.tab));
    });

    // Hero form
    document.getElementById('heroForm')?.addEventListener('submit', saveHero);
    document.getElementById('heroImage')?.addEventListener('input', function() {
      const prev = document.getElementById('heroImagePreview');
      if (this.value) { prev.src = this.value; prev.classList.remove('hidden'); }
      else { prev.classList.add('hidden'); }
    });

    // Prop main image preview
    document.getElementById('propMainImage')?.addEventListener('input', function() {
      const prev = document.getElementById('propMainImagePreview');
      if (this.value) { prev.src = this.value; prev.classList.remove('hidden'); }
      else { prev.classList.add('hidden'); }
    });

    // Stats form
    document.getElementById('statsForm')?.addEventListener('submit', saveStats);

    // Contact form
    document.getElementById('contactForm')?.addEventListener('submit', saveContact);

    // Testimonial form
    document.getElementById('testimonialForm')?.addEventListener('submit', saveTestimonial);

    // Star rating
    document.querySelectorAll('#starRatingInput .star').forEach(star => {
      star.addEventListener('click', () => {
        currentRating = +star.dataset.val;
        updateStarUI(currentRating);
      });
    });

    // Booking filters
    document.querySelectorAll('#bookingFilterTabs .ftab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#bookingFilterTabs .ftab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        bookingFilter = btn.dataset.filter;
        renderBookings();
      });
    });

    // Media upload zone
    const uploadZone = document.getElementById('uploadZone');
    if (uploadZone) {
      uploadZone.addEventListener('click', () => document.getElementById('mediaFileInput')?.click());
      uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('dragover'); });
      uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('dragover'));
      uploadZone.addEventListener('drop', e => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
        uploadMediaFiles(e.dataTransfer.files);
      });
    }

    document.getElementById('mediaFileInput')?.addEventListener('change', function() {
      uploadMediaFiles(this.files);
      this.value = '';
    });

    document.getElementById('mediaSearch')?.addEventListener('input', function() {
      renderMedia(this.value);
    });

    // Property image upload (mini zone)
    const propUploadZone = document.getElementById('propUploadZone');
    if (propUploadZone) {
      propUploadZone.addEventListener('click', () => document.getElementById('propImageFiles')?.click());
      propUploadZone.addEventListener('dragover', e => { e.preventDefault(); propUploadZone.style.borderColor = 'var(--primary)'; });
      propUploadZone.addEventListener('dragleave', () => propUploadZone.style.borderColor = '');
      propUploadZone.addEventListener('drop', e => {
        e.preventDefault();
        propUploadZone.style.borderColor = '';
        handlePropImages(e.dataTransfer.files);
      });
    }

    document.getElementById('propImageFiles')?.addEventListener('change', function() {
      handlePropImages(this.files);
      this.value = '';
    });

    // Image picker
    document.getElementById('pickerSearch')?.addEventListener('input', function() {
      renderImagePicker(this.value);
    });

    document.getElementById('pickerUpload')?.addEventListener('change', function() {
      uploadPickerFiles(this.files);
      this.value = '';
    });

    // Logo input
    document.getElementById('logoInput')?.addEventListener('change', function() {
      if (this.files[0]) {
        const url = URL.createObjectURL(this.files[0]);
        document.getElementById('logoPreview').src = url;
      }
    });

    // Settings
    document.getElementById('siteSettingsForm')?.addEventListener('submit', saveSiteSettings);
    document.getElementById('passwordForm')?.addEventListener('submit', changePassword);
  }

  function handlePropImages(files) {
    const previews = document.getElementById('propImagePreviews');
    Array.from(files).forEach(file => {
      pendingFiles.push(file);
      const reader = new FileReader();
      reader.onload = e => {
        const idx = pendingFiles.length - 1;
        const div = document.createElement('div');
        div.className = 'preview-thumb';
        div.dataset.idx = idx;
        div.innerHTML = `
          <img src="${e.target.result}">
          <button type="button" class="preview-remove" onclick="Admin.removePendingFile(${idx})">×</button>`;
        previews.appendChild(div);
      };
      reader.readAsDataURL(file);
    });
  }

  function removePendingFile(idx) {
    pendingFiles[idx] = null;
    const thumb = document.querySelector(`.preview-thumb[data-idx="${idx}"]`);
    if (thumb) thumb.remove();
  }

  // ===== AUTO-CHECK AUTH =====
  async function checkAuth() {
    if (!token) return false;
    try {
      await apiGet('/listings');
      return true;
    } catch { return false; }
  }

  // ===== BOOT =====
  async function boot() {
    document.getElementById('loginForm')?.addEventListener('submit', e => {
      e.preventDefault();
      login(document.getElementById('loginUser').value, document.getElementById('loginPass').value);
    });

    if (token) {
      const valid = await checkAuth();
      if (valid) {
        document.getElementById('loginScreen').classList.add('hidden');
        document.getElementById('dashboard').classList.remove('hidden');
        await init();
        return;
      } else {
        token = '';
        localStorage.removeItem('adminToken');
      }
    }
  }

  document.addEventListener('DOMContentLoaded', boot);

  return {
    showSection, openPropertyModal, closePropertyModal, deleteProperty,
    openTestimonialModal, closeTestimonialModal, deleteTestimonial,
    updateBookingStatus, deleteBooking,
    renderMedia, deleteImage, copyUrl,
    pickImage, closeImagePicker, selectPickerImage,
    removeExistingImage, removePendingFile
  };
})();

// Password toggle
function togglePw() {
  const input = document.getElementById('loginPass');
  const icon = document.querySelector('.pw-toggle i');
  if (input.type === 'password') {
    input.type = 'text';
    icon.className = 'fas fa-eye-slash';
  } else {
    input.type = 'password';
    icon.className = 'fas fa-eye';
  }
}
