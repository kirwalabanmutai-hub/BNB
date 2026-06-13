/* ===== DETAIL.JS — Listing detail page ===== */

const galleryImages = [
  "https://picsum.photos/seed/det1/1200/700",
  "https://picsum.photos/seed/det2/1200/700",
  "https://picsum.photos/seed/det3/1200/700",
  "https://picsum.photos/seed/det4/1200/700",
  "https://picsum.photos/seed/det5/1200/700"
];

let currentImg = 0;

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
const pricingData = { night: 3500, week: 21000, month: 70000, year: 750000 };
let selectedPeriod = 'night';
let guestCount = 2;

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
  const durationMap = { night: 1, week: 7, month: 30, year: 365 };
  const labelMap = { night: '1 night', week: '1 week', month: '1 month', year: '1 year' };
  const nights = durationMap[selectedPeriod];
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
const maxGuests = 8;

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

// Booking form submit
document.getElementById('bookingForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const checkIn = document.getElementById('checkIn')?.value;
  const checkOut = document.getElementById('checkOut')?.value;
  if (!checkIn || !checkOut) { alert('Please select check-in and check-out dates.'); return; }
  alert('Booking request sent! The host will contact you within 24 hours. Thank you!');
});

// FAQ accordion (reused on contact page)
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
document.addEventListener('DOMContentLoaded', () => {
  setGalleryImage(0);
  updatePriceMain();
  updateBreakdown();
  updateGuestUI();

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const fmt = d => d.toISOString().split('T')[0];
  const checkIn = document.getElementById('checkIn');
  const checkOut = document.getElementById('checkOut');
  if (checkIn) checkIn.min = fmt(today);
  if (checkOut) { checkOut.min = fmt(tomorrow); checkOut.value = fmt(tomorrow); }
  if (checkIn) checkIn.value = fmt(today);
});
