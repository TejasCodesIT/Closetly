import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormControl } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/auth.model';
import { SidebarComponent } from '../../components/sidebar/sidebar.component';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, SidebarComponent]
})
export class ProfileComponent implements OnInit {
  currentUser: User | null = null;
  editForm: FormGroup;
  loading = true;

  // Form controls
  get fullNameControl() { return this.editForm.get('fullName') as FormControl; }
  get emailControl() { return this.editForm.get('email') as FormControl; }

  constructor(
    private authService: AuthService,
    private formBuilder: FormBuilder
  ) {
    this.editForm = this.formBuilder.group({
      fullName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      latitude: [null],
      longitude: [null]
    });
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    if (this.currentUser) {
      this.editForm.patchValue({
        fullName: this.currentUser.fullName,
        email: this.currentUser.email,
        latitude: this.currentUser.latitude,
        longitude: this.currentUser.longitude
      });
    }
    this.loading = false;
  }

  cancelEdit(): void {
    // Reset form to original values
    if (this.currentUser) {
      this.editForm.patchValue({
        fullName: this.currentUser.fullName,
        email: this.currentUser.email,
        latitude: this.currentUser.latitude,
        longitude: this.currentUser.longitude
      });
    }
  }

  saveChanges(): void {
    if (this.editForm.invalid) return;
    // Call API to update user profile
    console.log('Updating profile:', this.editForm.value);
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
