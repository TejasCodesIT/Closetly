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
  loading = true;

  categories = [
    { name: 'Bags', icon: '👜', route: '/products', query: { category: 'bags' } },
    { name: 'Shoes', icon: '👠', route: '/products', query: { category: 'shoes' } },
    { name: 'Clothing', icon: '👗', route: '/products', query: { category: 'clothing' } },
    { name: 'Accessories', icon: '✨', route: '/products', query: { category: 'accessories' } }
  ];

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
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
}
