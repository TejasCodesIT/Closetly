import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { HeaderComponent } from '../../components/header/header.component';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterLink]
})
export class HomeComponent implements OnInit, OnDestroy {
  featuredProducts: Product[] = [];
  loading = true;

  // Hero carousel
  currentSlide = 0;
  prevSlide = -1;
  private slideInterval: any;

  heroSlides = [
    {
      label: 'WEDDING SEASON',
      title: 'Rent Luxury<br/>for Every Vow.',
      sub: 'Breathtaking bridal and occasion wear, curated for your most important day.',
      image: 'assets/images/homepage/hero-wedding.webp'
    },
    {
      label: 'BIRTHDAY GLAM',
      title: 'Dress Like<br/>You Mean It.',
      sub: 'Show-stopping looks for celebrations that deserve to be remembered.',
      image: 'assets/images/homepage/birthday-calm.webp'
    },
    {
      label: 'FESTIVE COLLECTION',
      title: 'Tradition Meets<br/>Modern Grace.',
      sub: 'Exquisite ethnic and fusion wear for every festive occasion.',
      image: 'assets/images/homepage/hero-modern.webp'
    },
    {
      label: 'EVERYDAY STYLE',
      title: 'Effortless<br/>Everyday Luxury.',
      sub: 'Premium casual and streetwear pieces for the way you actually live.',
      image: 'assets/images/homepage/hero-everyday.webp'
    }
  ];

  // Testimonial slider
  testimonialIndex = 0;
  private testiInterval: any;

  testimonials = [
    {
      text: 'Closetly completely changed how I approach getting dressed. I wore a ₹40,000 lehenga to my cousin\'s wedding for a fraction of the price. Absolutely flawless experience.',
      name: 'Priya Mehta',
      role: 'Fashion Blogger, Mumbai',
      initials: 'PM'
    },
    {
      text: 'As a stylist, I recommend Closetly to every client. The quality is impeccable and the selection rivals any boutique in the city. My go-to for editorial shoots.',
      name: 'Sarah Joshi',
      role: 'Celebrity Stylist, Delhi',
      initials: 'SJ'
    },
    {
      text: 'I\'ve sold over 200 pieces through Closetly. It\'s the most seamless platform for sellers — the logistics, authentication, payments — everything just works.',
      name: 'Ananya K.',
      role: 'Top Seller, Bangalore',
      initials: 'AK'
    },
    {
      text: 'Sustainable, affordable, and genuinely luxurious. I\'ve rented everything from gowns to streetwear. The circular fashion model is the future.',
      name: 'Meera Nair',
      role: 'Sustainable Living Creator',
      initials: 'MN'
    }
  ];

  categories = [
    { name: 'Wedding Wear',  icon: '👰', route: '/products', query: { category: 'wedding' },    gradient: 'linear-gradient(135deg, #2a1045, #6b21a8)', count: '2.4k' },
    { name: 'Party Wear',    icon: '🪩', route: '/products', query: { category: 'party' },      gradient: 'linear-gradient(135deg, #1a0533, #9333ea)', count: '1.8k' },
    { name: 'Festive',       icon: '✨', route: '/products', query: { category: 'festive' },    gradient: 'linear-gradient(135deg, #2d1200, #c2410c)', count: '3.1k' },
    { name: 'Casual',        icon: '👗', route: '/products', query: { category: 'casual' },     gradient: 'linear-gradient(135deg, #0a1628, #1d4ed8)', count: '5.2k' },
    { name: 'Accessories',   icon: '👜', route: '/products', query: { category: 'accessories'}, gradient: 'linear-gradient(135deg, #1a1a1a, #525252)', count: '980'  },
    { name: 'Footwear',      icon: '👠', route: '/products', query: { category: 'shoes' },      gradient: 'linear-gradient(135deg, #0f2a1a, #15803d)', count: '1.3k' },
  ];

  steps = [
    { icon: '🔍', title: 'Browse & Discover', desc: 'Explore thousands of verified luxury pieces filtered by occasion, size, and style.' },
    { icon: '📅', title: 'Rent or Buy',        desc: 'Choose your dates for rental or purchase outright. Secure checkout in seconds.' },
    { icon: '📦', title: 'Get Delivered',      desc: 'Insured, professionally packaged delivery to your doorstep — right on time.' },
    { icon: '✨', title: 'Wear & Shine',       desc: 'Look incredible. Return effortlessly. No dry cleaning — we handle it all.' },
  ];

  features = [
    { icon: '♻️', name: 'Sustainable Luxury',    desc: 'Circular fashion that reduces waste and your carbon footprint.' },
    { icon: '🔐', name: 'Verified Authentic',     desc: 'Every item authenticated by our in-house luxury experts.' },
    { icon: '🚚', name: 'Seamless Logistics',     desc: 'Insured shipping, professional cleaning, doorstep pickup.' },
    { icon: '💎', name: 'Affordable Premium',     desc: 'Wear ₹50k outfits for a fraction of the price. Every time.' },
  ];

  featuredSellers = [
    { id: 'seller1', name: 'Aisha Kapoor',  initials: 'AK', specialty: 'Bridal & Wedding', reviews: '247' },
    { id: 'seller2', name: 'Rhea Malhotra', initials: 'RM', specialty: 'Party & Occasion',  reviews: '189' },
    { id: 'seller3', name: 'Zoya Ahmed',    initials: 'ZA', specialty: 'Ethnic & Festive',  reviews: '312' },
    { id: 'seller4', name: 'Nisha Verma',   initials: 'NV', specialty: 'Contemporary',      reviews: '156' },
  ];

  tickerItems = [
    'New Arrivals Weekly', 'Verified Authentic', 'Free Insured Shipping',
    'Sustainable Fashion', '5,000+ Sellers', 'Easy Returns'
  ];

  private isBrowser: boolean;

  constructor(
    private productService: ProductService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit(): void {
    this.loadProducts();

    // Only start browser-only animations when running in browser
    if (this.isBrowser) {
      this.startCarousel();
      this.startTestimonialRotation();
      this.initScrollReveal();
    }
  }

  ngOnDestroy(): void {
    clearInterval(this.slideInterval);
    clearInterval(this.testiInterval);
  }

  private loadProducts(): void {
    this.productService.listProducts(0, 8).subscribe({
      next: (page) => {
        this.featuredProducts = page.products ?? [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.featuredProducts = [];
      }
    });
  }

  private startCarousel(): void {
    this.slideInterval = setInterval(() => this.nextSlideAction(), 5000);
  }

  private startTestimonialRotation(): void {
    this.testiInterval = setInterval(() => {
      this.testimonialIndex = (this.testimonialIndex + 1) % this.testimonials.length;
    }, 4500);
  }

  nextSlideAction(): void {
    this.prevSlide = this.currentSlide;
    this.currentSlide = (this.currentSlide + 1) % this.heroSlides.length;
  }

  prevSlideAction(): void {
    this.prevSlide = this.currentSlide;
    this.currentSlide = (this.currentSlide - 1 + this.heroSlides.length) % this.heroSlides.length;
  }

  goToSlide(index: number): void {
    this.prevSlide = this.currentSlide;
    this.currentSlide = index;
    clearInterval(this.slideInterval);
    this.startCarousel();
  }

  private initScrollReveal(): void {
    if (typeof window === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });

    setTimeout(() => {
      if (typeof document !== 'undefined') {
        document.querySelectorAll('.reveal-section').forEach(el => observer.observe(el));
      }
    }, 100);
  }
}