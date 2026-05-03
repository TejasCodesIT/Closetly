import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { finalize } from 'rxjs/operators';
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
  images: (File | {url: string; publicId: string})[] = [];
  existingImages: {url: string; publicId: string}[] = []; // Track original images with publicIds
  removedImagePublicIds: string[] = []; // Track images to remove
  imageSrcs: string[] = []; // Pre-computed src values to avoid function calls in template
  isSubmitting = false;
  isDeleting = false;
  showDeleteConfirm = false;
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
      rentPrice: [null],
      salePrice: [null],
      description: ['']
    });

    // Add dynamic validation: at least one price must be provided
    this.editForm.valueChanges.subscribe(() => {
      this.updatePriceValidation();
    });

    // Also update validation immediately when form is initialized
    this.updatePriceValidation();
  }

  private updatePriceValidation(): void {
    const rentPrice = this.editForm.get('rentPrice')?.value;
    const salePrice = this.editForm.get('salePrice')?.value;

    const hasRentPrice = rentPrice != null && rentPrice > 0;
    const hasSalePrice = salePrice != null && salePrice > 0;

    // If neither price is set, both become required
    if (!hasRentPrice && !hasSalePrice) {
      this.editForm.get('rentPrice')?.setValidators([Validators.required, Validators.min(0.01)]);
      this.editForm.get('salePrice')?.setValidators([Validators.required, Validators.min(0.01)]);
    } else {
      // If at least one price is set, make both optional
      this.editForm.get('rentPrice')?.setValidators(hasRentPrice ? [Validators.min(0.01)] : null);
      this.editForm.get('salePrice')?.setValidators(hasSalePrice ? [Validators.min(0.01)] : null);
    }

    this.editForm.get('rentPrice')?.updateValueAndValidity({ emitEvent: false });
    this.editForm.get('salePrice')?.updateValueAndValidity({ emitEvent: false });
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
    this.isSubmitting = false;
    this.isDeleting = false;
    this.showDeleteConfirm = false;
    this.editError = null;

    this.productService.getProduct(productId).subscribe({
      next: (product) => {
        this.editingProduct = product;
        
        // Debug: Log product data
        console.log('[Product Edit] Product data:', {
          id: product.id,
          title: product.title,
          category: product.category,
          brand: product.brand,
          condition: product.condition
        });
        
        this.existingImages = (product.images ?? []).map(url => ({
          url,
          publicId: this.extractPublicIdFromUrl(url) || ''
        }));
        this.images = [...this.existingImages];
        this.removedImagePublicIds = [];
        this.updateImageSrcs(); // Pre-compute src values

        const formData = {
          title: product.title,
          category: this.mapCategoryToFrontend(product.category ?? ''),
          brand: product.brand ?? '',
          size: this.mapSizeToFrontend(product.size ?? ''),
          condition: this.mapConditionToFrontend(product.condition ?? ''),
          rentPrice: product.rentPrice ?? null,
          salePrice: product.salePrice ?? product.buyPrice ?? null,
          description: product.description ?? ''
        };

        console.log('[Product Edit] Setting form data:', formData);
        this.editForm.patchValue(formData);
        
        // Handle null category: force user to select one
        if (!product.category) {
          console.warn('[Product Edit] Category is null, marking as touched to show validation');
          this.editForm.get('category')?.markAsTouched();
          this.editForm.get('category')?.setErrors({ required: true });
        }
        
        this.editForm.markAsPristine();
        this.editForm.markAsUntouched();

        // Update price validation after patching values
        this.updatePriceValidation();

        // Trigger validation update
        this.editForm.updateValueAndValidity();
        console.log('[Product Edit] Form valid after patch:', this.editForm.valid);
      },
      error: (err) => {
        this.toast.error(getErrorMessage(err, 'Failed to load product.'));
      }
    });
  }

  closeEdit(): void {
    this.editingProduct = null;
    this.images = [];
    this.existingImages = [];
    this.removedImagePublicIds = [];
    this.imageSrcs = []; // Clear pre-computed src values
    this.editError = null;
    this.isSubmitting = false;
    this.isDeleting = false;
    this.showDeleteConfirm = false;
  }

  onDeleteClick(): void {
    this.showDeleteConfirm = true;
  }

  confirmDelete(): void {
    if (!this.editingProduct) return;

    this.isDeleting = true;
    this.editError = null;

    this.productService.deleteProduct(this.editingProduct.id).subscribe({
      next: () => {
        this.products = this.products.filter(p => p.id !== this.editingProduct!.id);
        this.toast.success('Product deleted successfully.');
        this.closeEdit();
      },
      error: (err) => {
        this.editError = getErrorMessage(err, 'Failed to delete product.');
        this.isDeleting = false;
      }
    });
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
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
    this.updateImageSrcs(); // Update pre-computed src values
  }

  removeImage(index: number): void {
    const removedImage = this.images[index];

    // If it's an existing image object, mark it for removal
    if (typeof removedImage === 'object' && 'publicId' in removedImage) {
      if (removedImage.publicId) {
        this.removedImagePublicIds.push(removedImage.publicId);
      }
    }

    this.images.splice(index, 1);
    this.updateImageSrcs(); // Update pre-computed src values
  }

  private extractPublicIdFromUrl(url: string): string | null {
    // Extract public_id from Cloudinary URL
    // Example URL: https://res.cloudinary.com/demo/image/upload/v1234567890/folder/image.jpg
    try {
      const urlParts = url.split('/');
      const uploadIndex = urlParts.indexOf('upload');
      if (uploadIndex !== -1 && uploadIndex + 1 < urlParts.length) {
        // Remove version and file extension
        const publicIdWithVersion = urlParts.slice(uploadIndex + 1).join('/');
        const lastDotIndex = publicIdWithVersion.lastIndexOf('.');
        const publicId = lastDotIndex !== -1 ?
          publicIdWithVersion.substring(0, lastDotIndex) : publicIdWithVersion;
        // Remove version prefix (v1234567890/)
        return publicId.startsWith('v') && publicId.includes('/') ?
          publicId.substring(publicId.indexOf('/') + 1) : publicId;
      }
    } catch (e) {
      console.warn('Could not extract public_id from URL:', url);
    }
    return null;
  }

  getImageSrc(img: File | {url: string; publicId: string}): string {
    if (img instanceof File) return URL.createObjectURL(img);
    return img.url;
  }

  private updateImageSrcs(): void {
    this.imageSrcs = this.images.map(img => this.getImageSrc(img));
  }

  onUploadZoneClick(): void {
    this.fileInput?.nativeElement?.click();
  }

  onSubmit(): void {
    console.log('[Product Update] onSubmit called', {
      editingProductId: this.editingProduct?.id,
      isSubmitting: this.isSubmitting,
      isValid: this.editForm.valid
    });

    // Debug: Log invalid fields
    if (this.editForm.invalid) {
      console.log('[Product Update] Form is invalid. Invalid fields:');
      Object.keys(this.editForm.controls).forEach(key => {
        const control = this.editForm.get(key);
        if (control?.invalid) {
          console.log(`[Product Update] ${key}:`, {
            errors: control.errors,
            value: control.value,
            pristine: control.pristine,
            touched: control.touched
          });
        }
      });
    }

    if (!this.editingProduct || this.editForm.invalid || this.isSubmitting) return;

    this.isSubmitting = true;
    this.editError = null;

    const formValue = this.editForm.value;

    // Separate new files from existing images
    const newFiles = this.images.filter(img => img instanceof File) as File[];
    const keptImages = this.images.filter(img => typeof img === 'object' && 'url' in img) as {url: string; publicId: string}[];

    // Upload new images first
    const uploadPromises = newFiles.map(file => firstValueFrom(this.productService.uploadImage(file)));

    Promise.all(uploadPromises).then((uploadResults) => {
      const newImageUrls = uploadResults.filter(result => result !== undefined).map(result => result!.url);

      const request: ProductRequest = {
        title: formValue.title,
        description: formValue.description || '',
        brand: formValue.brand,
        category: formValue.category,
        size: formValue.size,
        condition: this.mapConditionToBackend(formValue.condition),
        salePrice: formValue.salePrice || undefined,
        rentPrice: formValue.rentPrice,
        // ✅ FIX: Infer listing type from the prices entered, not from existing product
        // This allows users to change the listing type when editing
        isForSale: formValue.salePrice != null && formValue.salePrice > 0,
        isForRent: formValue.rentPrice != null && formValue.rentPrice > 0,
        productType: this.inferProductType(formValue.salePrice, formValue.rentPrice),
        quantity: this.editingProduct!.quantity ?? 1,
        // For backward compatibility, include all current images
        images: [...keptImages.map(img => img.url), ...newImageUrls],
        // New image management fields
        newImageUrls: newImageUrls.length > 0 ? newImageUrls : undefined,
        removeImagePublicIds: this.removedImagePublicIds.length > 0 ? this.removedImagePublicIds : undefined,
        // Preserve existing location
        latitude: this.editingProduct!.latitude,
        longitude: this.editingProduct!.longitude,
        city: this.editingProduct!.city,
        address: this.editingProduct!.address,
        state: this.editingProduct!.state || 'Maharashtra'
      };

      // Debug log the payload
      console.log('[Product Update] FINAL JSON PAYLOAD:', JSON.stringify(request, null, 2));
      console.log('[Product Update] Inferred productType:', request.productType);
      console.log('[Product Update] Calculated isForSale:', request.isForSale);
      console.log('[Product Update] Calculated isForRent:', request.isForRent);

      this.productService.updateProduct(this.editingProduct!.id, request).pipe(
        finalize(() => {
          this.isSubmitting = false;
        })
      ).subscribe({
        next: () => {
          this.toast.success('Product updated successfully.');
          this.editForm.markAsPristine();
          this.editForm.markAsUntouched();
          this.images = [...this.images];
          this.updateImageSrcs(); // Update src values after successful update
          this.closeEdit();
          this.load();
        },
        error: (err) => {
          this.editError = getErrorMessage(err, 'Something went wrong, please try again later.');
        }
      });
    }).catch((error) => {
      console.error('Image upload failed:', error);
      this.editError = 'Failed to upload images. Please try again.';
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

  private mapConditionToBackend(condition: string): string {
    const conditionMap: { [key: string]: string } = {
      'new': 'NEW',
      'excellent': 'EXCELLENT',
      'good': 'GOOD',
      'fair': 'FAIR'
    };
    return conditionMap[condition] || 'GOOD';
  }

  private mapConditionToFrontend(condition: string): string {
    const conditionMap: { [key: string]: string } = {
      'NEW': 'new',
      'EXCELLENT': 'excellent',
      'GOOD': 'good',
      'FAIR': 'fair'
    };
    return conditionMap[condition] || 'good';
  }

  private mapCategoryToFrontend(category: string): string {
    if (!category) return '';
    
    // Convert to lowercase for comparison
    const normalized = category.toLowerCase().trim();
    
    // All valid categories from the dropdown
    const validCategories = [
      // Ethnic Wear
      'sarees', 'kurtis', 'salwar-suits', 'lehengas', 'dupattas',
      // Western Wear
      'tops', 'dresses', 'shirts', 'jeans', 'skirts',
      // Outerwear
      'jackets', 'shrugs', 'blazers',
      // Everyday
      'casual-wear', 'workwear', 'loungewear',
      // Occasion
      'party-wear', 'wedding-wear', 'festive-wear',
      // Fusion
      'indo-western', 'jacket-saree',
      // Accessories
      'bags', 'jewellery', 'belts', 'scarves', 'other',
      // Legacy categories
      'shoes', 'clothing', 'accessories', 'jewelry'
    ];
    
    // If it's already a valid category, return it as-is
    if (validCategories.includes(normalized)) {
      console.log(`[Category Mapping] "${category}" is valid, returning as-is`);
      return normalized;
    }
    
    // Legacy mapping for old category values
    const categoryMap: { [key: string]: string } = {
      'bag': 'bags',
      'shoe': 'shoes',
      'clothes': 'clothing',
      'accessory': 'accessories',
      'jewelry': 'jewellery',
      'watch': 'accessories',
      'men': 'clothing',
      'women': 'clothing',
      'kids': 'clothing'
    };
    
    const mapped = categoryMap[normalized];
    if (mapped) {
      console.log(`[Category Mapping] "${category}" -> "${mapped}"`);
      return mapped;
    }
    
    // If no mapping found, use as-is
    console.warn(`[Category Mapping] No mapping found for "${category}", using as-is`);
    return normalized;
  }

  private mapSizeToFrontend(size: string): string {
    if (!size) return '';
    
    // Convert to uppercase to match dropdown values
    const normalized = size.toUpperCase().trim();
    
    const sizeMap: { [key: string]: string } = {
      'EXTRA SMALL': 'XS',
      'SMALL': 'S',
      'MEDIUM': 'M',
      'LARGE': 'L',
      'EXTRA LARGE': 'XL',
      'FREE SIZE': 'FREE',
      'FREESIZE': 'FREE'
    };
    
    return sizeMap[normalized] || normalized;
  }

  private inferProductType(salePrice: number | null, rentPrice: number | null): 'RENT' | 'BUY' | 'BOTH' {
    const hasSalePrice = salePrice != null && salePrice > 0;
    const hasRentPrice = rentPrice != null && rentPrice > 0;

    if (hasSalePrice && hasRentPrice) {
      return 'BOTH';
    } else if (hasSalePrice) {
      return 'BUY';
    } else {
      return 'RENT';
    }
  }
}
