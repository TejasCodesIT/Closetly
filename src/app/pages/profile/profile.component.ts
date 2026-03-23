import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormControl } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { User } from '../../models/auth.model';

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

  // Form controls
  get fullNameControl() { return this.editForm.get('fullName') as FormControl; }
  get emailControl() { return this.editForm.get('email') as FormControl; }
  get phoneControl() { return this.editForm.get('phoneNumber') as FormControl; }

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private formBuilder: FormBuilder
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
    this.authService.getCurrentUser().subscribe(user => {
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
        this.currentUser = response;
        this.editForm.patchValue({
          fullName: response.fullName,
          email: response.email,
          phoneNumber: response.phoneNumber || '',
          latitude: response.latitude,
          longitude: response.longitude
        });
        this.isEditMode = false;
        alert('Profile updated successfully!');
      },
      error: (error) => {
        console.error('Error updating profile:', error);
        alert('Failed to update profile. Please try again.');
      }
    });
  }

  enterEditMode(): void {
    this.isEditMode = true;
  }

  onProfileImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.selectedImageFile = file;
  }

  changePassword(): void {
    if (this.passwordForm.invalid) return;
    const { newPassword, confirmPassword } = this.passwordForm.value;
    if (newPassword !== confirmPassword) {
      alert('New password and confirm password do not match.');
      return;
    }
    // Call API to change password
    console.log('Changing password');
    this.passwordForm.reset();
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

  logout(): void {
    this.authService.logout();
  }
}
