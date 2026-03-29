import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ProductService } from '../../services/product.service';
import { ProductRequest } from '../../models/product.model';
import { ToastService } from '../../services/toast.service';
import { BreadcrumbComponent, BreadcrumbItem } from '../../components/breadcrumb/breadcrumb.component';
import { getErrorMessage } from '../../utils/error.utils';

interface ProductImage {
  file: File;
  preview: string;
}

@Component({
  selector: 'app-list-new-item',
  imports: [CommonModule, ReactiveFormsModule, BreadcrumbComponent],
  templateUrl: './list-new-item.component.html',
  styleUrl: './list-new-item.component.scss'
})
export class ListNewItemComponent implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  itemForm: FormGroup;
  images: ProductImage[] = [];
  isSubmitting = false;
  listingType: 'RENT' | 'BUY' | 'BOTH' = 'RENT';

  constructor(
    private formBuilder: FormBuilder,
    private productService: ProductService,
    private router: Router,
    private toast: ToastService
  ) {
    this.itemForm = this.formBuilder.group({
      title: ['', Validators.required],
      category: ['', Validators.required],
      brand: ['', Validators.required],
      size: ['', Validators.required],
      condition: ['', Validators.required],
      listingType: ['RENT', Validators.required],
      rentPricePerDay: [null],
      salePrice: [null],
      description: ['']
    });

    this.onListingTypeChange('RENT');
  }

  breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Home', routerLink: '/home' },
    { label: 'Dashboard', routerLink: '/dashboard' },
    { label: 'List New Item' }
  ];

  ngOnInit(): void {}

  onFileSelected(event: any): void {
    const files: FileList = event.target.files;
    if (!files || files.length === 0) {
      return;
    }

    for (let i = 0; i < files.length && this.images.length < 10; i++) {
      const file = files[i];
      const duplicate = this.images.some(img => img.file.name === file.name && img.file.size === file.size);
      if (duplicate) {
        continue;
      }
      const preview = URL.createObjectURL(file);
      this.images.push({ file, preview });
    }

    if (this.images.length >= 10) {
      this.toast.info('Maximum of 10 images allowed');
    }
  }

  removeImage(index: number): void {
    if (index < 0 || index >= this.images.length) {
      return;
    }
    const removed = this.images.splice(index, 1)[0];
    if (removed && removed.preview) {
      URL.revokeObjectURL(removed.preview);
    }
  }

  onUploadZoneClick(): void {
    this.fileInput.nativeElement.click();
  }

  onListingTypeChange(type: 'RENT' | 'BUY' | 'BOTH'): void {
    this.listingType = type;
    this.itemForm.get('listingType')?.setValue(type);

    const rentControl = this.itemForm.get('rentPricePerDay');
    const saleControl = this.itemForm.get('salePrice');

    // Clear all validators first
    rentControl?.clearValidators();
    saleControl?.clearValidators();

    // Set validators based on listing type
    if (type === 'RENT') {
      // For RENT: rental price required, sale price not needed
      rentControl?.setValidators([Validators.required, Validators.min(1)]);
      saleControl?.setValue(null);
    } else if (type === 'BUY') {
      // For BUY: sale price required, rental price not needed
      saleControl?.setValidators([Validators.required, Validators.min(1)]);
      rentControl?.setValue(null);
    } else if (type === 'BOTH') {
      // For BOTH: both prices required
      rentControl?.setValidators([Validators.required, Validators.min(1)]);
      saleControl?.setValidators([Validators.required, Validators.min(1)]);
    }

    // Update form validity
    rentControl?.updateValueAndValidity();
    saleControl?.updateValueAndValidity();

    console.log(`[Listing Type] Changed to: ${type} | Rent required: ${type === 'RENT' || type === 'BOTH'} | Buy required: ${type === 'BUY' || type === 'BOTH'}`);
  }

  onSubmit(): void {
    this.itemForm.markAllAsTouched();

    if (!this.images.length) {
      this.toast.error('Please upload at least one image');
      return;
    }

    // Validate form
    if (this.itemForm.invalid) {
      console.error('[Product Creation] Form is invalid');
      return;
    }

    this.isSubmitting = true;
    const formValue = this.itemForm.value;

    console.log(`[Image Upload] Starting upload of ${this.images.length} images`);

    const uploadTasks = this.images.slice(0, 10).map((img, index) => {
      console.log(`[Image Upload] Uploading image ${index + 1}/${this.images.length}: ${img.file.name}`);
      return firstValueFrom(this.productService.uploadImage(img.file));
    });

    Promise.all(uploadTasks)
      .then(imageUrls => {
        console.log('[Image Upload] All images uploaded successfully:', imageUrls);
        console.log('[Image Upload] Images array type:', Array.isArray(imageUrls), 'Length:', imageUrls.length);

        if (!imageUrls || imageUrls.length === 0) {
          throw new Error('No image URLs returned from server');
        }

        // Verify each URL is a string
        imageUrls.forEach((url, idx) => {
          console.log(`[Image Upload] Image ${idx}: ${typeof url === 'string' ? url : 'NOT A STRING!'}`);
        });

        // ========== ENUM MAPPING: BUY not SALE ==========
        // Determine product type and flags based on listing type
        const listingType = formValue.listingType as 'RENT' | 'BUY' | 'BOTH';
        const isForRent = listingType === 'RENT' || listingType === 'BOTH';
        const isForBuy = listingType === 'BUY' || listingType === 'BOTH';

        console.log(`[Enum Mapping] Listing Type: ${listingType} → productType: ${listingType}`);
        console.log(`[Enum Mapping] isForRent: ${isForRent}, isForBuy: ${isForBuy}`);

        // Validate pricing requirements
        if (isForRent && (!formValue.rentPricePerDay || formValue.rentPricePerDay <= 0)) {
          throw new Error('Daily rental price is required for rent listings');
        }
        if (isForBuy && (!formValue.salePrice || formValue.salePrice <= 0)) {
          throw new Error('Sale price is required for buy listings');
        }

        // Ensure images is always an array of strings
        const imagesArray: string[] = Array.isArray(imageUrls) ? imageUrls : [imageUrls];
        console.log('[Image Processing] Final images array:', imagesArray);
        console.log('[Image Processing] Images count:', imagesArray.length);
        imagesArray.forEach((url, i) => {
          if (typeof url !== 'string') {
            console.error(`[Image Processing] ERROR: Image ${i} is not a string:`, typeof url, url);
            throw new Error(`Image ${i} is not a valid URL string`);
          }
          console.log(`[Image Processing] Image ${i} URL:`, url);
        });

        // ========== PAYLOAD CONSTRUCTION: No undefined values ==========
        const productRequest: ProductRequest = {
          title: formValue.title,
          description: formValue.description || '',
          brand: formValue.brand,
          category: formValue.category,
          size: formValue.size,
          condition: formValue.condition,
          productType: listingType,
          salePrice: isForBuy ? formValue.salePrice : null,
          rentPricePerDay: isForRent ? formValue.rentPricePerDay : null,
          isForSale: isForBuy,
          isForRent: isForRent,
          quantity: 1,
          images: imagesArray
        };

        // Log the ACTUAL JSON payload that will be sent
        const jsonPayload = JSON.stringify(productRequest, null, 2);
        console.log('[Product Creation] ACTUAL JSON PAYLOAD:', jsonPayload);
        console.log('[Product Creation] Payload Validation:');
        console.log('  - productType:', productRequest.productType);
        console.log('  - isForSale:', productRequest.isForSale);
        console.log('  - isForRent:', productRequest.isForRent);
        console.log('  - title:', productRequest.title);
        console.log('  - description:', productRequest.description, `(length: ${productRequest.description?.length || 0})`);
        console.log('  - salePrice:', productRequest.salePrice, '(required for BUY)');
        console.log('  - rentPricePerDay:', productRequest.rentPricePerDay, '(required for RENT)');
        console.log('  - images array:', Array.isArray(productRequest.images), 'Length:', productRequest.images!.length);

        this.productService.createProduct(productRequest).subscribe({
          next: () => {
            console.log('[Product Creation] Product created successfully');
            this.isSubmitting = false;
            this.toast.success('Item listed successfully!');
            this.router.navigate(['/user-dashboard']);
          },
          error: (error) => {
            console.error('[Product Creation] Error creating product:', error);
            this.isSubmitting = false;
            this.toast.error(getErrorMessage(error, 'Something went wrong, please try again later.'));
          }
        });
      })
      .catch(error => {
        console.error('[Image Upload] Error uploading images:', error);
        this.isSubmitting = false;
        const errorMessage = error?.message || getErrorMessage(error, 'Image upload failed. Please try again.');
        console.error('[Image Upload] Error message:', errorMessage);
        this.toast.error(errorMessage);
      });
  }

  saveAsDraft(): void {
    // Implement save as draft functionality
    console.log('Save as draft');
  }

  cancel(): void {
    this.router.navigate(['/user-dashboard']);
  }

  trackByImage(index: number, item: { preview: string; file: File }): string {
    return item.preview;
  }

  ngOnDestroy(): void {
    this.images.forEach(img => URL.revokeObjectURL(img.preview));
  }
}
