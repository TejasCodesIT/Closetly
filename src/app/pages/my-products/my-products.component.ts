import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { ToastService } from '../../services/toast.service';
import { Product, ProductRequest } from '../../models/product.model';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { getErrorMessage } from '../../utils/error.utils';

@Component({
  selector: 'app-my-products',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ProductCardComponent, RouterLink],
  templateUrl: './my-products.component.html',
  styleUrl: './my-products.component.scss'
})
export class MyProductsComponent implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  loading = false;
  products: Product[] = [];
  editingProduct: Product | null = null;
  editForm!: FormGroup;
  images: (File | string)[] = [];
  isSubmitting = false;
  editError: string | null = null;

  constructor(
    private productService: ProductService,
    private formBuilder: FormBuilder,
    private toast: ToastService
  ) {
    this.initForm();
  }

  private initForm(): void {
    this.editForm = this.formBuilder.group({
      title: ['', Validators.required],
      category: ['', Validators.required],
      brand: ['', Validators.required],
      size: ['', Validators.required],
      condition: ['', Validators.required],
      rentPricePerDay: [null, Validators.required],
      salePrice: [null],
      description: ['']
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.productService.getMyProducts().subscribe({
      next: (p) => {
        this.products = p ?? [];
        this.loading = false;
      },
      error: (err) => {
        this.products = [];
        this.loading = false;
        this.toast.error(getErrorMessage(err, 'Unable to load products.'));
      }
    });
  }

  onEdit(productId: number): void {
    this.productService.getProduct(productId).subscribe({
      next: (product) => {
        this.editingProduct = product;
        this.images = product.images?.slice() ?? [];
        this.editForm.patchValue({
          title: product.title,
          category: product.category ?? '',
          brand: product.brand ?? '',
          size: product.size ?? '',
          condition: product.condition ?? '',
          rentPricePerDay: product.rentPricePerDay ?? null,
          salePrice: product.salePrice ?? product.buyPrice ?? null,
          description: product.description ?? ''
        });
        this.editError = null;
      },
      error: (err) => {
        this.toast.error(getErrorMessage(err, 'Failed to load product.'));
      }
    });
  }

  closeEdit(): void {
    this.editingProduct = null;
    this.images = [];
    this.editError = null;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    if (files) {
      for (let i = 0; i < files.length && this.images.length < 10; i++) {
        this.images.push(files[i]);
      }
    }
    input.value = '';
  }

  removeImage(index: number): void {
    this.images.splice(index, 1);
  }

  getImageSrc(img: File | string): string {
    if (typeof img === 'string') return img;
    return URL.createObjectURL(img);
  }

  onUploadZoneClick(): void {
    this.fileInput?.nativeElement?.click();
  }

  onSubmit(): void {
    if (!this.editingProduct || this.editForm.invalid || this.isSubmitting) return;

    this.isSubmitting = true;
    this.editError = null;

    const formValue = this.editForm.value;
    const imagePromises = this.images.map((img) =>
      typeof img === 'string' ? Promise.resolve(img) : this.fileToBase64(img as File)
    );

    Promise.all(imagePromises).then((imageStrings) => {
      const request: ProductRequest = {
        title: formValue.title,
        description: formValue.description || '',
        brand: formValue.brand,
        size: formValue.size,
        condition: formValue.condition,
        salePrice: formValue.salePrice || undefined,
        rentPricePerDay: formValue.rentPricePerDay,
        isForSale: !!formValue.salePrice,
        isForRent: !!formValue.rentPricePerDay,
        quantity: this.editingProduct!.quantity ?? 1,
        images: imageStrings
      };

      this.productService.updateProduct(this.editingProduct!.id, request).subscribe({
        next: () => {
          this.toast.success('Product updated successfully.');
          this.closeEdit();
          this.load();
          this.isSubmitting = false;
        },
        error: (err) => {
          this.editError = getErrorMessage(err, 'Something went wrong, please try again later.');
          this.isSubmitting = false;
        }
      });
    }).catch(() => {
      this.editError = 'Failed to process images';
      this.isSubmitting = false;
    });
  }

  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (e) => reject(e);
    });
  }
}
