/* ===== HOME.JS — Home page functionality ===== */

// Render featured listings
function renderFeaturedListings() {
  const container = document.getElementById('featuredListings');
  if (!container) return;

  const featured = listingsData.filter(l => l.featured).slice(0, 6);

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
document.addEventListener('DOMContentLoaded', renderFeaturedListings);
