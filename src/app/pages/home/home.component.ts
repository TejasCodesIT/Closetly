import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { ProductCardComponent } from '../../components/product-card/product-card.component';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterLink, ProductCardComponent]
})
export class HomeComponent implements OnInit {
  featuredProducts: Product[] = [];
  newArrivals: Product[] = [];
  trendingProducts: Product[] = [];
  loading = true;

  categories = [
    {
      name: 'Dresses',
      icon: '👗',
      color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      path: '/products'
    },
    {
      name: 'Tops',
      icon: '👚',
      color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      path: '/products'
    },
    {
      name: 'Bottoms',
      icon: '👖',
      color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      path: '/products'
    },
    {
      name: 'Accessories',
      icon: '👜',
      color: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      path: '/products'
    },
    {
      name: 'Outerwear',
      icon: '🧥',
      color: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      path: '/products'
    },
    {
      name: 'Shoes',
      icon: '👞',
      color: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
      path: '/products'
    }
  ];

  stats = [
    { label: 'Premium Items', value: '10K+', icon: '✨' },
    { label: 'Happy Users', value: '50K+', icon: '😊' },
    { label: 'Same-Day Delivery', value: 'Available', icon: '🚚' },
    { label: 'Money-Back Guarantee', value: '100%', icon: '💰' }
  ];

  testimonials = [
    {
      name: 'Sarah Mitchell',
      role: 'Fashion Blogger',
      text: 'Closetly has transformed my wardrobe! High-quality pieces at affordable rental prices.',
      avatar: 'S'
    },
    {
      name: 'Emma Rodriguez',
      role: 'Entrepreneur',
      text: 'I love switching up my style without breaking the bank. Best fashion platform ever!',
      avatar: 'E'
    },
    {
      name: 'Jessica Chen',
      role: 'Student',
      text: 'Perfect for special events! Great selection and delivery was super fast.',
      avatar: 'J'
    }
  ];

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    this.loadFeaturedProducts();
  }

  loadFeaturedProducts(): void {
    this.productService.listProducts(0, 12).subscribe({
      next: (page) => {
        const products = page.content;
        this.featuredProducts = products.slice(0, 4);
        this.newArrivals = products.slice(4, 8);
        this.trendingProducts = products.slice(8, 12);
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading featured products:', error);
        this.loading = false;
      }
    });
  }

  scrollToSection(sectionId: string): void {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
