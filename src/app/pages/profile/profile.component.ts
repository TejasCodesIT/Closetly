import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormControl } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { CustomToastService } from '../../components/toast-container.component';
import { User } from '../../models/auth.model';
import imageCompression from 'browser-image-compression';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule]
})
export class ProfileComponent implements OnInit {
  currentUser: User | null = null;
  editForm: FormGroup;
  passwordForm: FormGroup;
  loading = true;
  isEditMode = false;
  selectedImageFile: File | null = null;
  previewUrl: string | null = null;
  isUploading = false;
  uploadError = '';
  isChangingPassword = false;
  passwordError = '';

  // Form controls
  get fullNameControl() { return this.editForm.get('fullName') as FormControl; }
  get emailControl() { return this.editForm.get('email') as FormControl; }
  get phoneControl() { return this.editForm.get('phoneNumber') as FormControl; }

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private toastService: CustomToastService,
    private formBuilder: FormBuilder,
    private router: Router
  ) {
    this.editForm = this.formBuilder.group({
      fullName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phoneNumber: [''],
      latitude: [null],
      longitude: [null]
    });

    this.passwordForm = this.formBuilder.group({
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required, Validators.minLength(8)]]
    });
  }

  ngOnInit(): void {
    this.userService.user$.subscribe(user => {
      this.currentUser = user;
      if (this.currentUser) {
        this.editForm.patchValue({
          fullName: this.currentUser.fullName,
          email: this.currentUser.email,
          phoneNumber: this.currentUser.phoneNumber || '',
          latitude: this.currentUser.latitude,
          longitude: this.currentUser.longitude
        });
      }
      this.loading = false;
    });
  }

  cancelEdit(): void {
    this.isEditMode = false;
    // Reset form to original values
    if (this.currentUser) {
      this.editForm.patchValue({
        fullName: this.currentUser.fullName,
        email: this.currentUser.email,
        phoneNumber: (this.currentUser as any).phoneNumber || '',
        latitude: this.currentUser.latitude,
        longitude: this.currentUser.longitude
      });
    }
  }

  saveChanges(): void {
    if (this.editForm.invalid) return;
    const formData = this.editForm.value;
    console.log('Updating profile:', formData);
    
    this.userService.updateProfile(formData).subscribe({
      next: (response: User) => {
        console.log('Profile updated successfully:', response);
        this.currentUser = { ...this.currentUser, ...response } as User;
        this.editForm.patchValue({
          fullName: response.fullName,
          email: response.email,
          phoneNumber: response.phoneNumber || '',
          latitude: response.latitude,
          longitude: response.longitude
        });
        this.isEditMode = false;
        this.toastService.success('Profile updated successfully!');
      },
      error: (error) => {
        console.error('Error updating profile:', error);
        this.toastService.error('Failed to update profile. Please try again.');
      }
    });
  }

  enterEditMode(): void {
    this.isEditMode = true;
  }

  async onProfileImageSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.uploadError = '';
    this.previewUrl = null;

    if (!file) {
      this.selectedImageFile = null;
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.uploadError = 'Please select a valid image file.';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.uploadError = 'Image must be smaller than 5MB.';
      return;
    }

    try {
      const compressedFile = await imageCompression(file, {
        maxSizeMB: 0.8,
        maxWidthOrHeight: 1200,
        useWebWorker: true,
      });
      this.selectedImageFile = compressedFile;
      const reader = new FileReader();
      reader.onload = () => {
        this.previewUrl = reader.result as string;
      };
      reader.readAsDataURL(compressedFile);
    } catch (error) {
      console.error('Image compression failed', error);
      this.uploadError = 'Unable to compress selected image. Please try a different file.';
      this.selectedImageFile = file;
      const reader = new FileReader();
      reader.onload = () => {
        this.previewUrl = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  uploadProfileImage(): void {
    if (!this.selectedImageFile || !this.currentUser) {
      return;
    }

    const formData = new FormData();
    formData.append('file', this.selectedImageFile);
    formData.append('customerName', this.currentUser.fullName || 'profile_image');

    this.isUploading = true;
    this.uploadError = '';

    this.userService.uploadProfileImage(formData).subscribe({
      next: (response: User) => {
        const updatedUser = { ...this.currentUser, ...response } as User;
        this.userService.setUser(updatedUser);
        this.previewUrl = null;
        this.selectedImageFile = null;
        this.isUploading = false;
        this.authService.loadCurrentUser();
        this.toastService.success('Profile image updated successfully!');
      },
      error: (error) => {
        console.error('Profile image upload error:', error);
        this.uploadError = 'Failed to upload profile image. Please try again.';
        this.toastService.error('Failed to upload profile image. Please try again.');
        this.isUploading = false;
      }
    });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) return;

    const { currentPassword, newPassword, confirmPassword } = this.passwordForm.value;

    if (newPassword !== confirmPassword) {
      this.passwordError = 'New password and confirm password do not match.';
      return;
    }

    this.isChangingPassword = true;
    this.passwordError = '';

    this.userService.changePassword({ currentPassword, newPassword }).subscribe({
      next: () => {
        this.isChangingPassword = false;
        this.passwordForm.reset();
        this.toastService.success('Password updated successfully. Please login again.');
        this.authService.logout();
        this.userService.setUser(null);
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.isChangingPassword = false;
        const message = err?.error?.message || err?.message || 'Failed to update password. Please try again.';
        this.passwordError = message;
        this.toastService.error(message);
      }
    });
  }

  updateLocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.editForm.patchValue({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        }
      );
    }
  }

  getTimestamp(): number {
    return Date.now();
  }
}
