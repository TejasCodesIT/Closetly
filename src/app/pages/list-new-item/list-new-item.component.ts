import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ProductService } from '../../services/product.service';
import { LocationService } from '../../services/location.service';
import { LocationModel } from '../../models/location.model';
import { ProductRequest } from '../../models/product.model';
import { ToastService } from '../../services/toast.service';
import { BreadcrumbItem } from '../../components/breadcrumb/breadcrumb.component';
import { getErrorMessage } from '../../utils/error.utils';

interface ProductImage {
  file: File;
  preview: string;
  isUploading: boolean;
  uploadProgress: number;
  uploadedUrl?: {url: string; publicId: string};
  error?: string;
}

interface Step {
  id: number;
  title: string;
  subtitle: string;
  isValid: boolean;
}

@Component({
  selector: 'app-list-new-item',
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './list-new-item.component.html',
  styleUrl: './list-new-item.component.scss'
})
export class ListNewItemComponent implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  // Stepper state
  currentStep = 0;
  steps: Step[] = [
    { id: 0, title: 'Upload Images', subtitle: 'Add photos of your item', isValid: false },
    { id: 1, title: 'Item Details', subtitle: 'Tell us about your item', isValid: false },
    { id: 2, title: 'Pricing', subtitle: 'Set your rental and sale prices', isValid: false },
    { id: 3, title: 'Location', subtitle: 'Where is your item located?', isValid: false },
    { id: 4, title: 'Review', subtitle: 'Review and list your item', isValid: true }
  ];

  // Form groups for each step
  imageForm: FormGroup;
  detailsForm: FormGroup;
  pricingForm: FormGroup;
  locationForm: FormGroup;

  // Image management
  images: ProductImage[] = [];
  isDragOver = false;
  isUploadingImages = false;
  uploadedImagesCount = 0;

  // Other state
  listingType: 'RENT' | 'BUY' | 'BOTH' = 'RENT';
  selectedLocation: LocationModel | null = null;
  locationError = '';
  isSubmitting = false;
  showCustomCategory = false;
  customCategory = '';

  selectedCategory: string = '';

  constructor(
    private formBuilder: FormBuilder,
    private productService: ProductService,
    private locationService: LocationService,
    private router: Router,
    private toast: ToastService
  ) {
    // Initialize form groups
    this.imageForm = this.formBuilder.group({
      images: [[]]
    });

    this.detailsForm = this.formBuilder.group({
      title: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.maxLength(1000)]],
      brand: ['', Validators.required],
      category: ['', Validators.required],
      size: ['', Validators.required],
      condition: ['', Validators.required]
    });

    this.pricingForm = this.formBuilder.group({
      listingType: ['RENT', Validators.required],
      rentPrice: [null],
      salePrice: [null],
      quantity: [1, [Validators.required, Validators.min(1)]]
    });

    this.locationForm = this.formBuilder.group({
      address: ['']
    });

    this.onListingTypeChange('RENT');
  }

  breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Home', routerLink: '/home' },
    { label: 'Dashboard', routerLink: '/dashboard' },
    { label: 'List New Item' }
  ];

  ngOnInit(): void {
    this.setupFormSubscriptions();
    this.updateStepValidity();

    this.locationService.location$.subscribe(location => {
      this.selectedLocation = location;
      this.locationError = '';
      this.updateStepValidity();
    });

    if (!this.selectedLocation) {
      this.locationService.getCurrentLocationFromBrowser()
        .then(location => {
          this.locationService.setLocation(location);
        })
        .catch(error => {
          console.warn('[Location] Could not get browser location', error);
          this.locationError = 'Please select location manually';
        });
    }
  }

  private setupFormSubscriptions(): void {
    // Subscribe to form value changes for real-time validation
    this.detailsForm.valueChanges.subscribe(() => {
      this.updateStepValidity();
    });

    this.pricingForm.valueChanges.subscribe(() => {
      this.updateStepValidity();
    });

    this.locationForm.valueChanges.subscribe(() => {
      this.updateStepValidity();
    });

    // Listen to listing type changes specifically
    this.pricingForm.get('listingType')?.valueChanges.subscribe((type: 'RENT' | 'BUY' | 'BOTH') => {
      this.onListingTypeChange(type);
    });

    // Listen to category changes for custom category
    this.detailsForm.get('category')?.valueChanges.subscribe((value: string) => {
      this.showCustomCategory = value === 'other';
      if (!this.showCustomCategory) {
        this.customCategory = '';
      }
    });
  }

  // Stepper methods
  nextStep(): void {
    if (this.currentStep < this.steps.length - 1 && this.isCurrentStepValid()) {
      this.currentStep++;
      this.updateStepValidity();
    }
  }

  previousStep(): void {
    if (this.currentStep > 0) {
      this.currentStep--;
    }
  }

  goToStep(stepId: number): void {
    if (stepId >= 0 && stepId < this.steps.length && this.canAccessStep(stepId)) {
      this.currentStep = stepId;
    }
  }

  isCurrentStepValid(): boolean {
    return this.steps[this.currentStep].isValid;
  }

  canAccessStep(stepId: number): boolean {
    // Can access previous steps, but not future steps unless current is valid
    if (stepId < this.currentStep) return true;
    if (stepId === this.currentStep) return true;
    return this.steps[this.currentStep].isValid;
  }

  updateStepValidity(): void {
    this.steps[0].isValid = this.images.length > 0;
    this.steps[1].isValid = this.detailsForm.valid;
    this.steps[2].isValid = this.pricingForm.valid;
    this.steps[3].isValid = this.selectedLocation !== null;
    this.steps[4].isValid = true; // Review step is always valid
  }

  getProgressPercentage(): number {
    return ((this.currentStep + 1) / this.steps.length) * 100;
  }

  // Drag & Drop methods
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.processFiles(files);
    }
  }

  onFileSelected(event: any): void {
    const files: FileList = event.target.files;
    if (files && files.length > 0) {
      this.processFiles(files);
    }
  }

  private processFiles(files: FileList): void {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    for (let i = 0; i < files.length && this.images.length < 10; i++) {
      const file = files[i];

      // Validate file type
      if (!allowedTypes.includes(file.type)) {
        this.toast.error(`Invalid file type: ${file.name}. Only image files are allowed.`);
        continue;
      }

      // Validate file size
      if (file.size > maxSize) {
        this.toast.error(`File too large: ${file.name}. Maximum size is 10MB.`);
        continue;
      }

      // Check for duplicates
      const duplicate = this.images.some(img => img.file.name === file.name && img.file.size === file.size);
      if (duplicate) {
        this.toast.info(`Duplicate file skipped: ${file.name}`);
        continue;
      }

      const preview = URL.createObjectURL(file);
      this.images.push({
        file,
        preview,
        isUploading: false,
        uploadProgress: 0
      });
    }

    this.updateStepValidity();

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
    this.updateStepValidity();
  }

  onUploadZoneClick(): void {
    this.fileInput.nativeElement.click();
  }

  onListingTypeChange(type: 'RENT' | 'BUY' | 'BOTH'): void {
    this.listingType = type;
    this.pricingForm.get('listingType')?.setValue(type);

    const rentControl = this.pricingForm.get('rentPrice');
    const saleControl = this.pricingForm.get('salePrice');

    // Clear all validators first
    rentControl?.clearValidators();
    saleControl?.clearValidators();

    // Set validators based on listing type
    if (type === 'RENT') {
      rentControl?.setValidators([Validators.required, Validators.min(0.01)]);
      saleControl?.setValue(null);
    } else if (type === 'BUY') {
      saleControl?.setValidators([Validators.required, Validators.min(0.01)]);
      rentControl?.setValue(null);
    } else if (type === 'BOTH') {
      rentControl?.setValidators([Validators.required, Validators.min(0.01)]);
      saleControl?.setValidators([Validators.required, Validators.min(0.01)]);
    }

    // Update form validity
    rentControl?.updateValueAndValidity();
    saleControl?.updateValueAndValidity();

    console.log(`[Listing Type] Changed to: ${type} | Rent required: ${type === 'RENT' || type === 'BOTH'} | Buy required: ${type === 'BUY' || type === 'BOTH'}`);
  }

  getEstimatedMonthlyEarnings(): number {
    const rentPrice = this.pricingForm.get('rentPrice')?.value;
    if (!rentPrice || rentPrice <= 0) return 0;
    // Assuming average rental duration of 7 days per month
    return Math.round(rentPrice * 7);
  }

  askChangeLocation(): void {
    const query = prompt('Enter city to change location', this.selectedLocation?.city || '');
    if (!query?.trim()) {
      return;
    }
    this.locationService.searchCity(query.trim()).subscribe({
      next: location => {
        this.locationService.setLocation(location);
        this.selectedLocation = location;
      },
      error: err => {
        console.error('Failed to set location', err);
        this.toast.error('Could not resolve location. Please try again.');
      }
    });
  }

  async onSubmit(): Promise<void> {
    // Mark all forms as touched
    this.detailsForm.markAllAsTouched();
    this.pricingForm.markAllAsTouched();
    this.locationForm.markAllAsTouched();

    // Validate all forms
    if (!this.detailsForm.valid || !this.pricingForm.valid || !this.locationForm.valid) {
      this.toast.error('Please fill in all required fields');
      return;
    }

    if (this.detailsForm.get('category')?.value === 'other' && !this.customCategory.trim()) {
      this.toast.error('Please enter a custom category');
      return;
    }

    if (!this.images.length) {
      this.toast.error('Please upload at least one image');
      return;
    }

    if (!this.selectedLocation || this.selectedLocation.lat == null || this.selectedLocation.lng == null) {
      this.toast.error('Please select your location before listing the product');
      return;
    }

    this.isSubmitting = true;
    this.isUploadingImages = true;
    this.uploadedImagesCount = 0;

    try {
      // Upload images with progress tracking
      const imageUrls: string[] = [];
      const imagePublicIds: string[] = [];

      for (let i = 0; i < this.images.length; i++) {
        const image = this.images[i];
        image.isUploading = true;
        image.uploadProgress = 0;

        try {
          console.log(`[Image Upload] Uploading image ${i + 1}/${this.images.length}: ${image.file.name}`);
          const uploadResult = await firstValueFrom(this.productService.uploadImage(image.file));
          image.uploadedUrl = uploadResult;
          image.isUploading = false;
          image.uploadProgress = 100;
          imageUrls.push(uploadResult.url);
          imagePublicIds.push(uploadResult.publicId);
          this.uploadedImagesCount++;
          console.log(`[Image Upload] Image ${i + 1} uploaded successfully: ${uploadResult.url}`);
        } catch (error) {
          image.isUploading = false;
          image.error = 'Upload failed';
          console.error(`[Image Upload] Failed to upload image ${i + 1}:`, error);
          throw new Error(`Failed to upload image: ${image.file.name}`);
        }
      }

      this.isUploadingImages = false;

      if (!imageUrls || imageUrls.length === 0) {
        throw new Error('No image URLs returned from server');
      }

      // Build product request
      const productRequest: ProductRequest = {
        title: this.detailsForm.get('title')?.value,
        description: this.detailsForm.get('description')?.value || '',
        brand: this.detailsForm.get('brand')?.value,
        category: this.detailsForm.get('category')?.value === 'other' ? this.customCategory : this.detailsForm.get('category')?.value,
        size: this.detailsForm.get('size')?.value,
        condition: this.mapConditionToBackend(this.detailsForm.get('condition')?.value),
        productType: this.pricingForm.get('listingType')?.value,
        salePrice: this.listingType === 'BUY' || this.listingType === 'BOTH' ? this.pricingForm.get('salePrice')?.value : null,
        rentPrice: this.listingType === 'RENT' || this.listingType === 'BOTH' ? this.pricingForm.get('rentPrice')?.value : null,
        isForSale: this.listingType === 'BUY' || this.listingType === 'BOTH',
        isForRent: this.listingType === 'RENT' || this.listingType === 'BOTH',
        quantity: this.pricingForm.get('quantity')?.value,
        images: imageUrls,
        latitude: this.selectedLocation?.lat,
        longitude: this.selectedLocation?.lng,
        city: this.selectedLocation?.city,
        address: this.locationForm.get('address')?.value || null,
        state: 'Maharashtra'
      };

      // Log the final payload with detailed breakdown
      console.log('[Product Creation] listingType:', this.listingType);
      console.log('[Product Creation] isForSale calculation: listingType === BUY || BOTH?', this.listingType === 'BUY' || this.listingType === 'BOTH', '=> isForSale:', productRequest.isForSale);
      console.log('[Product Creation] isForRent calculation: listingType === RENT || BOTH?', this.listingType === 'RENT' || this.listingType === 'BOTH', '=> isForRent:', productRequest.isForRent);
      console.log('[Product Creation] productType:', productRequest.productType);
      console.log('[Product Creation] salePrice:', productRequest.salePrice);
      console.log('[Product Creation] rentPrice:', productRequest.rentPrice);
      const jsonPayload = JSON.stringify(productRequest, null, 2);
      console.log('[Product Creation] FINAL JSON PAYLOAD:', jsonPayload);

      // Submit product
      await firstValueFrom(this.productService.createProduct(productRequest));

      console.log('[Product Creation] Product created successfully');
      this.toast.success('Item listed successfully!');
      this.router.navigate(['/dashboard/my-products']);

    } catch (error) {
      console.error('[Product Creation] Error:', error);
      this.isUploadingImages = false;
      this.toast.error(getErrorMessage(error, 'Something went wrong, please try again later.'));
    } finally {
      this.isSubmitting = false;
    }
  }

  cancel(): void {
    this.router.navigate(['/dashboard']);
  }

  trackByImage(index: number, item: { preview: string; file: File }): string {
    return item.preview;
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

  ngOnDestroy(): void {
    this.images.forEach(img => URL.revokeObjectURL(img.preview));
  }

  onCategoryChange() {
  if (this.selectedCategory === 'other') {
    this.showCustomCategory = true;
  } else {
    this.showCustomCategory = false;
    this.customCategory = '';
  }
}

getFinalCategory() {
  return this.selectedCategory === 'other'
    ? this.customCategory
    : this.selectedCategory;
}
}

