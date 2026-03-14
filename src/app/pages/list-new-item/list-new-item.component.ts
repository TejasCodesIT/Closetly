import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { ProductRequest } from '../../models/product.model';

@Component({
  selector: 'app-list-new-item',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './list-new-item.component.html',
  styleUrl: './list-new-item.component.scss'
})
export class ListNewItemComponent implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  itemForm: FormGroup;
  images: File[] = [];
  isSubmitting = false;

  constructor(
    private formBuilder: FormBuilder,
    private productService: ProductService,
    private router: Router
  ) {
    this.itemForm = this.formBuilder.group({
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

  ngOnInit(): void {}

  onFileSelected(event: any): void {
    const files = event.target.files;
    if (files) {
      for (let i = 0; i < files.length && this.images.length < 10; i++) {
        this.images.push(files[i]);
      }
    }
  }

  removeImage(index: number): void {
    this.images.splice(index, 1);
  }

  onUploadZoneClick(): void {
    this.fileInput.nativeElement.click();
  }

  onSubmit(): void {
    if (this.itemForm.invalid) return;

    this.isSubmitting = true;
    const formValue = this.itemForm.value;

    // Convert images to base64 strings
    const imagePromises = this.images.map(file => this.fileToBase64(file));

    Promise.all(imagePromises).then(imageStrings => {
      const productRequest: ProductRequest = {
        title: formValue.title,
        description: formValue.description || '',
        brand: formValue.brand,
        size: formValue.size,
        condition: formValue.condition,
        salePrice: formValue.salePrice || undefined,
        rentPricePerDay: formValue.rentPricePerDay,
        isForSale: !!formValue.salePrice,
        isForRent: !!formValue.rentPricePerDay,
        quantity: 1,
        images: imageStrings
      };

      this.productService.createProduct(productRequest).subscribe({
        next: () => {
          alert('Item listed successfully!');
          this.router.navigate(['/user-dashboard']);
        },
        error: (error) => {
          console.error('Error listing item:', error);
          this.isSubmitting = false;
        }
      });
    }).catch(error => {
      console.error('Error converting images:', error);
      this.isSubmitting = false;
    });
  }

  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  }

  saveAsDraft(): void {
    // Implement save as draft functionality
    console.log('Save as draft');
  }

  cancel(): void {
    this.router.navigate(['/user-dashboard']);
  }

  getImageUrl(file: File): string {
    return URL.createObjectURL(file);
  }
}
