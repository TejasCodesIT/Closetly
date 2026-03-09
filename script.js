/* ========================================
   Product Details Page Script
   ======================================== */

// Sample product images (for demonstration)
const productImages = [
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"%3E%3Crect fill="%23f5f5f5" width="400" height="500"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" font-size="20" fill="%23999"%3EProduct Image 1%3C/text%3E%3C/svg%3E',
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"%3E%3Crect fill="%23f0e6d2" width="400" height="500"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" font-size="20" fill="%23999"%3EProduct Image 2%3C/text%3E%3C/svg%3E',
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"%3E%3Crect fill="%23e8d4b8" width="400" height="500"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" font-size="20" fill="%23999"%3EProduct Image 3%3C/text%3E%3C/svg%3E',
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"%3E%3Crect fill="%238b4513" width="400" height="500"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" font-size="20" fill="%23fff"%3EProduct Image 4%3C/text%3E%3C/svg%3E',
];

// Initialize
document.addEventListener('DOMContentLoaded', function() {
  initializeThumbnails();
  initializeAccordion();
  initializeDatePicker();
});

/* ========================================
   Thumbnail Image Switching
   ======================================== */

function initializeThumbnails() {
  const thumbnails = document.querySelectorAll('.product-thumbnail');
  const mainImage = document.getElementById('mainImage');

  thumbnails.forEach((thumbnail) => {
    thumbnail.addEventListener('click', function(e) {
      e.preventDefault();

      // Remove active class from all thumbnails
      thumbnails.forEach(thumb => thumb.classList.remove('product-thumbnail--active'));

      // Add active class to clicked thumbnail
      this.classList.add('product-thumbnail--active');

      // Update main image
      const index = this.dataset.imageIndex;
      mainImage.src = productImages[index];
      mainImage.style.opacity = '0.8';

      // Fade in effect
      setTimeout(() => {
        mainImage.style.opacity = '1';
      }, 100);
    });
  });
}

/* ========================================
   Accordion
   ======================================== */

function initializeAccordion() {
  const accordionHeaders = document.querySelectorAll('.accordion__header');

  accordionHeaders.forEach((header) => {
    header.setAttribute('aria-expanded', 'false');

    header.addEventListener('click', function(e) {
      e.preventDefault();

      const isExpanded = this.getAttribute('aria-expanded') === 'true';
      const item = this.parentElement;

      // Close all accordions
      document.querySelectorAll('.accordion__item').forEach((accordionItem) => {
        const accordionHeader = accordionItem.querySelector('.accordion__header');
        accordionHeader.setAttribute('aria-expanded', 'false');
      });

      // Open clicked accordion if it was closed
      if (!isExpanded) {
        this.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

/* ========================================
   Date Picker
   ======================================== */

function initializeDatePicker() {
  const startDateInput = document.querySelector('input[type="date"]:first-of-type');
  const endDateInput = document.querySelector('input[type="date"]:last-of-type');
  const durationValue = document.querySelector('.rental-card__duration-value');

  function updateDuration() {
    if (startDateInput.value && endDateInput.value) {
      const startDate = new Date(startDateInput.value);
      const endDate = new Date(endDateInput.value);
      const diffTime = endDate - startDate;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays >= 0) {
        durationValue.textContent = `${diffDays} Day${diffDays !== 1 ? 's' : ''}`;
      } else {
        durationValue.textContent = 'Invalid dates';
      }
    }
  }

  // Update duration on date change
  startDateInput?.addEventListener('change', updateDuration);
  endDateInput?.addEventListener('change', updateDuration);

  // Initial duration calculation
  updateDuration();
}

/* ========================================
   Button Event Listeners
   ======================================== */

// Rent Now button
const rentButton = document.querySelector('.btn--primary');
if (rentButton) {
  rentButton.addEventListener('click', function() {
    console.log('Rent Now clicked');
    // Add your rental logic here
  });
}

// Buy Now button
const buyButton = document.querySelector('.btn--secondary');
if (buyButton) {
  buyButton.addEventListener('click', function() {
    console.log('Buy Now clicked');
    // Add your buy logic here
  });
}

// Add to Bag button
const addToCartButton = document.querySelector('.btn-add-to-bag');
if (addToCartButton) {
  addToCartButton.addEventListener('click', function() {
    console.log('Added to Bag');
    // Add to bag logic
    alert('Item added to bag!');
  });
}

// Chat with Seller button
const chatButton = document.querySelector('.seller-info__chat');
if (chatButton) {
  chatButton.addEventListener('click', function() {
    console.log('Chat with Seller clicked');
    // Add chat logic here
  });
}

// Load More Reviews button
const loadMoreButton = document.querySelector('.btn-load-more');
if (loadMoreButton) {
  loadMoreButton.addEventListener('click', function() {
    console.log('Load More Reviews clicked');
    alert('Loading more reviews...');
    // Add load more logic here
  });
}

/* ========================================
   Smooth Scrolling
   ======================================== */

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', function(e) {
    const href = this.getAttribute('href');
    if (href !== '#' && document.querySelector(href)) {
      e.preventDefault();
      document.querySelector(href).scrollIntoView({
        behavior: 'smooth',
      });
    }
  });
});
