/* ===== HOME.JS — Home page functionality ===== */

let homeFeatured = [];

// Fetch listings from API, fall back to static data
async function getListings() {
  try {
    const res = await fetch('/api/listings');
    if (!res.ok) throw new Error('API unavailable');
    return await res.json();
  } catch {
    return typeof listingsData !== 'undefined' ? listingsData : [];
  }
}

// Fetch content from API, fall back to defaults
async function getSiteContent() {
  try {
    const res = await fetch('/api/content');
    if (!res.ok) throw new Error('API unavailable');
    return await res.json();
  } catch {
    return null;
  }
}

// Apply dynamic content to the homepage
function applyContent(content) {
  if (!content) return;
  const { hero, stats, contact, site } = content;

  if (hero) {
    const titleEl = document.querySelector('.hero-title, [data-content="hero-title"]');
    const subtitleEl = document.querySelector('.hero-subtitle, [data-content="hero-subtitle"]');
    const ctaEl = document.querySelector('.hero-cta, [data-content="hero-cta"]');
    if (titleEl && hero.title) titleEl.textContent = hero.title;
    if (subtitleEl && hero.subtitle) subtitleEl.textContent = hero.subtitle;
    if (ctaEl && hero.ctaText) ctaEl.textContent = hero.ctaText;
    if (hero.image) {
      const heroSection = document.querySelector('.hero, .hero-section, [data-hero]');
      if (heroSection) heroSection.style.backgroundImage = `url('${hero.image}')`;
    }
  }

  if (stats && Array.isArray(stats)) {
    const statEls = document.querySelectorAll('.stat-number[data-target]');
    statEls.forEach((el, i) => {
      if (stats[i]) {
        el.dataset.target = stats[i].value;
        el.dataset.suffix = stats[i].suffix || '';
        const labelEl = el.closest('.stat-item')?.querySelector('.stat-label');
        if (labelEl && stats[i].label) labelEl.textContent = stats[i].label;
      }
    });
  }

  if (contact) {
    const phoneEls = document.querySelectorAll('[data-contact="phone"]');
    const emailEls = document.querySelectorAll('[data-contact="email"]');
    phoneEls.forEach(el => { if (contact.phone) el.textContent = contact.phone; });
    emailEls.forEach(el => { if (contact.email) el.textContent = contact.email; });
    const waLinks = document.querySelectorAll('a[href*="wa.me"]');
    waLinks.forEach(a => { if (contact.whatsapp) a.href = `https://wa.me/${contact.whatsapp}`; });
  }

  if (site) {
    const logoEls = document.querySelectorAll('img.logo, .nav-logo img, .site-logo');
    logoEls.forEach(img => { if (site.logo) img.src = site.logo; });
  }
}

// Render featured listings
function renderFeaturedListings(listings) {
  const container = document.getElementById('featuredListings');
  if (!container) return;
  const featured = listings.filter(l => l.featured && l.status !== 'inactive').slice(0, 6);
  if (featured.length === 0) {
    container.innerHTML = '<p style="text-align:center;color:#777;padding:40px">No featured listings yet.</p>';
    return;
  }
  container.innerHTML = featured.map(listing => `
    <div class="listing-card">
      <div class="card-image">
        <img src="${listing.image}" alt="${listing.name}" loading="lazy">
        <div class="card-badge">KES ${listing.priceNight.toLocaleString()}/night</div>
        <button class="card-wishlist" aria-label="Save to wishlist"><i class="far fa-heart"></i></button>
        <div class="card-type-tag">${listing.type}</div>
      </div>
      <div class="card-body">
        <div class="card-location"><i class="fas fa-location-dot"></i> ${listing.location}</div>
        <h3 class="card-title"><a href="listing-detail.html?id=${listing.id}">${listing.name}</a></h3>
        <div class="card-meta">
          <span><i class="fas fa-bed"></i> ${listing.beds} bed${listing.beds > 1 ? 's' : ''}</span>
          <span><i class="fas fa-shower"></i> ${listing.baths} bath${listing.baths > 1 ? 's' : ''}</span>
          <span><i class="fas fa-users"></i> ${listing.guests} guests</span>
        </div>
        <div class="card-rating">
          <span class="stars">${'★'.repeat(Math.floor(listing.rating))}${listing.rating % 1 ? '½' : ''}</span>
          <span class="rating-val">${listing.rating}</span>
          <span class="rating-count">(${listing.reviews} reviews)</span>
        </div>
        <a href="listing-detail.html?id=${listing.id}" class="btn btn-primary btn-sm btn-full">View Details</a>
      </div>
    </div>
  `).join('');
}

// Search form handler
const searchForm = document.getElementById('heroSearchForm');
if (searchForm) {
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const location = document.getElementById('searchLocation').value;
    const guests = document.getElementById('searchGuests').value;
    const params = new URLSearchParams();
    if (location) params.set('location', location);
    if (guests) params.set('guests', guests);
    window.location.href = `listings.html?${params.toString()}`;
  });
}

// Hero tag quick search
document.querySelectorAll('.hero-tag').forEach(tag => {
  tag.addEventListener('click', () => {
    const location = tag.dataset.location || '';
    window.location.href = `listings.html?location=${encodeURIComponent(location)}`;
  });
});

// Animated counter for stats
function animateCounter(el, target, prefix = '', suffix = '') {
  const duration = 1800;
  const start = performance.now();
  const update = (now) => {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = prefix + Math.floor(eased * target).toLocaleString() + suffix;
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

const statsObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const target = parseInt(el.dataset.target);
      const suffix = el.dataset.suffix || '';
      animateCounter(el, target, '', suffix);
      statsObserver.unobserve(el);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('.stat-number[data-target]').forEach(el => {
  statsObserver.observe(el);
});

// Init on DOM ready
document.addEventListener('DOMContentLoaded', async () => {
  const [listings, content] = await Promise.all([getListings(), getSiteContent()]);
  applyContent(content);
  renderFeaturedListings(listings);
});
