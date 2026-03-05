import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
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
  isEditing = false;
  loading = true;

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
    console.log(this.currentUser);
    const token = localStorage.getItem('token');
    this.loading = false;
  }

  toggleEdit(): void {
    this.isEditing = !this.isEditing;
  }

  saveChanges(): void {
    if (this.editForm.invalid) return;
    // Call API to update user profile
    console.log('Updating profile:', this.editForm.value);
    this.isEditing = false;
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
