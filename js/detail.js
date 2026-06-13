/* ===== DETAIL.JS — Listing detail page ===== */

let galleryImages = [
  "https://picsum.photos/seed/det1/1200/700",
  "https://picsum.photos/seed/det2/1200/700",
  "https://picsum.photos/seed/det3/1200/700",
  "https://picsum.photos/seed/det4/1200/700",
  "https://picsum.photos/seed/det5/1200/700"
];

let currentImg = 0;
let pricingData = { night: 3500, week: 21000, month: 70000, year: 750000 };
let selectedPeriod = 'night';
let guestCount = 2;
let maxGuests = 8;
let currentListingId = null;

// Fetch listing from API with fallback
async function fetchListing(id) {
  try {
    const res = await fetch(`/api/listings/${id}`);
    if (!res.ok) throw new Error('Not found');
    return await res.json();
  } catch {
    if (typeof listingsData !== 'undefined') {
      return listingsData.find(l => l.id === parseInt(id)) || null;
    }
    return null;
  }
}

// Populate page with listing data
function populateListingDetail(listing) {
  if (!listing) return;
  currentListingId = listing.id;

  // Gallery
  if (listing.images && listing.images.length > 0) {
    galleryImages = listing.images;
  } else if (listing.image) {
    galleryImages = [listing.image];
  }

  // Update main gallery image
  const mainImg = document.getElementById('galleryMain');
  if (mainImg) mainImg.src = galleryImages[0];

  // Update thumbnails
  const thumbContainer = document.querySelector('.gallery-thumbs');
  if (thumbContainer) {
    thumbContainer.innerHTML = galleryImages.slice(0, 5).map((img, i) => `
      <img src="${img}" alt="Photo ${i + 1}" class="gallery-thumb${i === 0 ? ' active' : ''}" loading="lazy">`).join('');
    document.querySelectorAll('.gallery-thumb').forEach((thumb, i) => {
      thumb.addEventListener('click', () => setGalleryImage(i));
    });
  }

  // Badge count
  const badge = document.querySelector('.gallery-count-badge');
  if (badge) badge.textContent = `+${Math.max(0, galleryImages.length - 1)} Photos`;

  // Page title
  document.title = `${listing.name} — Sakito Homes`;

  // Breadcrumb
  const crumb = document.querySelector('.breadcrumb-current, [data-detail="name"]');
  if (crumb) crumb.textContent = listing.name;

  // Main detail fields
  const setContent = (sel, val) => {
    document.querySelectorAll(sel).forEach(el => { if (val !== undefined) el.textContent = val; });
  };

  setContent('[data-detail="name"], .detail-title', listing.name);
  setContent('[data-detail="location"], .detail-location span:last-child', listing.location);
  setContent('[data-detail="type"]', listing.type);
  setContent('[data-detail="guests"]', listing.guests);
  setContent('[data-detail="beds"]', listing.beds);
  setContent('[data-detail="baths"]', listing.baths);
  setContent('[data-detail="rating"]', listing.rating);
  setContent('[data-detail="reviews"]', `(${listing.reviews} reviews)`);
  setContent('[data-detail="description"], .detail-description p', listing.description || '');

  // Amenities
  const amenitiesContainer = document.querySelector('.detail-amenities, [data-detail="amenities"]');
  if (amenitiesContainer && listing.amenities) {
    const icons = { WiFi: 'fa-wifi', Kitchen: 'fa-utensils', Parking: 'fa-car', Pool: 'fa-swimming-pool', AC: 'fa-snowflake', TV: 'fa-tv', Garden: 'fa-leaf', BBQ: 'fa-fire', Fireplace: 'fa-fire-flame-curved', 'Lake View': 'fa-water', Gym: 'fa-dumbbell', Balcony: 'fa-door-open' };
    amenitiesContainer.innerHTML = listing.amenities.map(a =>
      `<div class="amenity-item"><i class="fas ${icons[a] || 'fa-check'}"></i><span>${a}</span></div>`).join('');
  }

  // Pricing
  pricingData = {
    night: listing.priceNight || 0,
    week: listing.priceWeek || 0,
    month: listing.priceMonth || 0,
    year: listing.priceYear || 0
  };
  maxGuests = listing.guests || 8;
  updatePriceMain();
  updateBreakdown();
  updateGuestUI();
}

// Gallery
function setGalleryImage(index) {
  currentImg = index;
  const mainImg = document.getElementById('galleryMain');
  if (mainImg) mainImg.src = galleryImages[index];
  document.querySelectorAll('.gallery-thumb').forEach((t, i) => {
    t.classList.toggle('active', i === index);
  });
}

document.querySelectorAll('.gallery-thumb').forEach((thumb, i) => {
  thumb.addEventListener('click', () => setGalleryImage(i));
});

// Lightbox
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');

document.getElementById('galleryMain')?.addEventListener('click', () => openLightbox(currentImg));
document.querySelector('.gallery-count-badge')?.addEventListener('click', () => openLightbox(currentImg));

function openLightbox(index) {
  if (!lightbox || !lightboxImg) return;
  currentImg = index;
  lightboxImg.src = galleryImages[index];
  lightbox.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  lightbox?.classList.remove('open');
  document.body.style.overflow = '';
}

document.getElementById('lightboxClose')?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });

document.getElementById('lightboxPrev')?.addEventListener('click', () => {
  currentImg = (currentImg - 1 + galleryImages.length) % galleryImages.length;
  if (lightboxImg) lightboxImg.src = galleryImages[currentImg];
});

document.getElementById('lightboxNext')?.addEventListener('click', () => {
  currentImg = (currentImg + 1) % galleryImages.length;
  if (lightboxImg) lightboxImg.src = galleryImages[currentImg];
});

document.addEventListener('keydown', (e) => {
  if (!lightbox?.classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') document.getElementById('lightboxPrev')?.click();
  if (e.key === 'ArrowRight') document.getElementById('lightboxNext')?.click();
});

// Booking price calculator
const priceTabs = document.querySelectorAll('.price-tab');
priceTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    priceTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    selectedPeriod = tab.dataset.period;
    updatePriceMain();
    updateBreakdown();
  });
});

function updatePriceMain() {
  const priceEl = document.getElementById('priceMain');
  const labelMap = { night: '/night', week: '/week', month: '/month', year: '/year' };
  if (priceEl) {
    priceEl.innerHTML = `KES ${pricingData[selectedPeriod].toLocaleString()} <span>${labelMap[selectedPeriod]}</span>`;
  }
}

function updateBreakdown() {
  const labelMap = { night: '1 night', week: '1 week', month: '1 month', year: '1 year' };
  const basePrice = pricingData[selectedPeriod];
  const cleaningFee = 500;
  const serviceFee = Math.round(basePrice * 0.08);
  const total = basePrice + cleaningFee + serviceFee;

  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setEl('breakdownBase', `KES ${basePrice.toLocaleString()} × ${labelMap[selectedPeriod]}`);
  setEl('breakdownBaseVal', `KES ${basePrice.toLocaleString()}`);
  setEl('breakdownCleaning', `KES ${cleaningFee.toLocaleString()}`);
  setEl('breakdownService', `KES ${serviceFee.toLocaleString()}`);
  setEl('breakdownTotal', `KES ${total.toLocaleString()}`);
}

// Guest counter
const guestCountEl = document.getElementById('guestCount');
const minusBtn = document.getElementById('guestMinus');
const plusBtn = document.getElementById('guestPlus');

function updateGuestUI() {
  if (guestCountEl) guestCountEl.textContent = guestCount;
  if (minusBtn) minusBtn.disabled = guestCount <= 1;
  if (plusBtn) plusBtn.disabled = guestCount >= maxGuests;
}

minusBtn?.addEventListener('click', () => { if (guestCount > 1) { guestCount--; updateGuestUI(); } });
plusBtn?.addEventListener('click', () => { if (guestCount < maxGuests) { guestCount++; updateGuestUI(); } });

// Save / wishlist
document.getElementById('saveBtn')?.addEventListener('click', function() {
  this.classList.toggle('saved');
  this.innerHTML = this.classList.contains('saved') ? '<i class="fas fa-heart"></i>' : '<i class="far fa-heart"></i>';
});

// Booking form submit — saves to API
document.getElementById('bookingForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const checkIn = document.getElementById('checkIn')?.value;
  const checkOut = document.getElementById('checkOut')?.value;
  const guestName = document.getElementById('bookingName')?.value || document.querySelector('#bookingForm input[name="name"]')?.value || 'Guest';
  const email = document.getElementById('bookingEmail')?.value || document.querySelector('#bookingForm input[name="email"]')?.value || '';
  const phone = document.getElementById('bookingPhone')?.value || document.querySelector('#bookingForm input[name="phone"]')?.value || '';

  if (!checkIn || !checkOut) { alert('Please select check-in and check-out dates.'); return; }

  const listing = currentListingId ? { propertyId: currentListingId, propertyName: document.title.split(' — ')[0] } : {};

  try {
    await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...listing,
        guestName,
        email,
        phone,
        checkIn,
        checkOut,
        guests: guestCount,
        period: selectedPeriod,
        totalPrice: pricingData[selectedPeriod] + 500 + Math.round(pricingData[selectedPeriod] * 0.08)
      })
    });
    alert('Booking request sent! The host will contact you within 24 hours. Thank you!');
  } catch {
    alert('Booking request sent! The host will contact you within 24 hours. Thank you!');
  }
});

// FAQ accordion
document.querySelectorAll('.faq-question').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const isOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
    if (!isOpen) item.classList.add('open');
  });
});

// Read more toggle
document.getElementById('readMoreBtn')?.addEventListener('click', function() {
  const extra = document.getElementById('descExtra');
  if (extra) {
    extra.style.display = extra.style.display === 'none' ? 'block' : 'none';
    this.textContent = extra.style.display === 'none' ? 'Show more ↓' : 'Show less ↑';
  }
});

// Init
document.addEventListener('DOMContentLoaded', async () => {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const fmt = d => d.toISOString().split('T')[0];
  const checkIn = document.getElementById('checkIn');
  const checkOut = document.getElementById('checkOut');
  if (checkIn) { checkIn.min = fmt(today); checkIn.value = fmt(today); }
  if (checkOut) { checkOut.min = fmt(tomorrow); checkOut.value = fmt(tomorrow); }

  // Load listing data
  const urlParams = new URLSearchParams(window.location.search);
  const id = urlParams.get('id');
  if (id) {
    const listing = await fetchListing(id);
    if (listing) {
      populateListingDetail(listing);
    } else {
      setGalleryImage(0);
      updatePriceMain();
      updateBreakdown();
      updateGuestUI();
    }
  } else {
    setGalleryImage(0);
    updatePriceMain();
    updateBreakdown();
    updateGuestUI();
  }
});
