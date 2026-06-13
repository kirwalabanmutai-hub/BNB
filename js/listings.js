/* ===== LISTINGS.JS — Browse & filter listings ===== */

let allListingsData = [];
let filtered = [];
let currentView = 'grid';
let maxPrice = 6500;
let selectedAmenities = [];

// Fetch from API with fallback
async function fetchListings() {
  try {
    const res = await fetch('/api/listings');
    if (!res.ok) throw new Error('API unavailable');
    const data = await res.json();
    return data.filter(l => l.status !== 'inactive');
  } catch {
    return typeof listingsData !== 'undefined' ? listingsData : [];
  }
}

function renderListings() {
  const container = document.getElementById('listingsGrid');
  const countEl = document.getElementById('listingsCount');
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="listings-empty">
        <div class="empty-icon"><i class="fas fa-magnifying-glass"></i></div>
        <h3>No listings found</h3>
        <p>Try adjusting your filters or search for a different location.</p>
        <button class="btn btn-outline" onclick="resetAllFilters()">Clear Filters</button>
      </div>`;
    if (countEl) countEl.innerHTML = '<strong>0</strong> properties found';
    return;
  }

  if (countEl) countEl.innerHTML = `<strong>${filtered.length}</strong> propert${filtered.length === 1 ? 'y' : 'ies'} found`;

  container.innerHTML = filtered.map(listing => `
    <div class="listing-card" data-id="${listing.id}">
      <div class="card-image">
        <img src="${listing.image}" alt="${listing.name}" loading="lazy">
        <div class="card-badge">KES ${listing.priceNight.toLocaleString()}/night</div>
        <button class="card-wishlist" aria-label="Save to wishlist"><i class="far fa-heart"></i></button>
        <div class="card-type-tag">${listing.type}</div>
        ${listing.new ? '<div class="card-new-badge">New</div>' : ''}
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
          <span class="stars">${'★'.repeat(Math.floor(listing.rating))}${'☆'.repeat(5 - Math.ceil(listing.rating))}</span>
          <span class="rating-val">${listing.rating}</span>
          <span class="rating-count">(${listing.reviews} reviews)</span>
        </div>
        <a href="listing-detail.html?id=${listing.id}" class="btn btn-primary btn-sm btn-full" style="margin-top:14px">View Details</a>
      </div>
    </div>
  `).join('');
}

function applyFilters() {
  const searchVal = (document.getElementById('searchInput')?.value || '').toLowerCase();
  const typeChecked = [...document.querySelectorAll('.type-check:checked')].map(c => c.value);
  const guestVal = parseInt(document.getElementById('guestFilter')?.value || '0');
  const sortVal = document.getElementById('sortSelect')?.value || 'rating';
  const priceMax = parseInt(document.getElementById('priceRange')?.value || maxPrice);

  filtered = allListingsData.filter(l => {
    const matchSearch = !searchVal || l.name.toLowerCase().includes(searchVal) || l.location.toLowerCase().includes(searchVal);
    const matchType = typeChecked.length === 0 || typeChecked.includes(l.type);
    const matchGuests = guestVal === 0 || l.guests >= guestVal;
    const matchPrice = l.priceNight <= priceMax;
    const matchAmenities = selectedAmenities.length === 0 || selectedAmenities.every(a => l.amenities.includes(a));
    return matchSearch && matchType && matchGuests && matchPrice && matchAmenities;
  });

  filtered.sort((a, b) => {
    if (sortVal === 'price-asc') return a.priceNight - b.priceNight;
    if (sortVal === 'price-desc') return b.priceNight - a.priceNight;
    if (sortVal === 'rating') return b.rating - a.rating;
    if (sortVal === 'reviews') return b.reviews - a.reviews;
    return 0;
  });

  renderListings();
}

function resetAllFilters() {
  document.querySelectorAll('.type-check').forEach(c => c.checked = false);
  document.querySelectorAll('.amenity-tag').forEach(t => t.classList.remove('selected'));
  const searchInput = document.getElementById('searchInput');
  if (searchInput) searchInput.value = '';
  const priceRange = document.getElementById('priceRange');
  if (priceRange) { priceRange.value = maxPrice; updatePriceDisplay(maxPrice); }
  const guestFilter = document.getElementById('guestFilter');
  if (guestFilter) guestFilter.value = '0';
  selectedAmenities = [];
  filtered = [...allListingsData];
  applyFilters();
}

function updatePriceDisplay(val) {
  const el = document.getElementById('priceRangeDisplay');
  if (el) el.textContent = `KES ${parseInt(val).toLocaleString()}`;
}

// View toggle
document.querySelectorAll('.view-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const grid = document.getElementById('listingsGrid');
    if (!grid) return;
    grid.classList.toggle('list-view', btn.dataset.view === 'list');
  });
});

// Price range slider
const priceRange = document.getElementById('priceRange');
if (priceRange) {
  priceRange.addEventListener('input', () => {
    updatePriceDisplay(priceRange.value);
    applyFilters();
  });
}

const sortSelect = document.getElementById('sortSelect');
if (sortSelect) sortSelect.addEventListener('change', applyFilters);

const searchInput = document.getElementById('searchInput');
if (searchInput) searchInput.addEventListener('input', applyFilters);

document.querySelectorAll('.type-check, .guest-check').forEach(cb => {
  cb.addEventListener('change', applyFilters);
});

const guestFilter = document.getElementById('guestFilter');
if (guestFilter) guestFilter.addEventListener('change', applyFilters);

document.querySelectorAll('.amenity-tag').forEach(tag => {
  tag.addEventListener('click', () => {
    tag.classList.toggle('selected');
    const amenity = tag.dataset.amenity;
    if (tag.classList.contains('selected')) {
      selectedAmenities.push(amenity);
    } else {
      selectedAmenities = selectedAmenities.filter(a => a !== amenity);
    }
    applyFilters();
  });
});

const resetBtn = document.getElementById('resetFilters');
if (resetBtn) resetBtn.addEventListener('click', resetAllFilters);

const mobileFilterToggle = document.getElementById('mobileFilterToggle');
const filterSidebar = document.getElementById('filterSidebar');
if (mobileFilterToggle && filterSidebar) {
  mobileFilterToggle.addEventListener('click', () => {
    filterSidebar.classList.toggle('mobile-open');
    document.body.style.overflow = filterSidebar.classList.contains('mobile-open') ? 'hidden' : '';
  });
}

// Read URL params
const urlParams = new URLSearchParams(window.location.search);
const locationParam = urlParams.get('location');
if (locationParam && searchInput) {
  searchInput.value = locationParam;
}

// Init
document.addEventListener('DOMContentLoaded', async () => {
  updatePriceDisplay(maxPrice);
  const container = document.getElementById('listingsGrid');
  if (container) container.innerHTML = '<div style="text-align:center;padding:60px;color:#777"><i class="fas fa-spinner fa-spin" style="font-size:2rem"></i><p style="margin-top:12px">Loading properties...</p></div>';
  allListingsData = await fetchListings();
  filtered = [...allListingsData];
  applyFilters();
});
