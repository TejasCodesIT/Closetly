import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { SupportService } from '../../services/support.service';
import { ToastService } from '../../services/toast.service';
import { SupportRequestPayload } from '../../models/support-request.model';

@Component({
  selector: 'app-help',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './help.component.html',
  styleUrls: ['./help.component.scss']
})
export class HelpComponent implements OnInit {
  helpForm: FormGroup;
  loading = false;
  successMessage = '';
  errorMessage = '';
  issueTypes = ['Payment Issue', 'Product Issue', 'Technical Bug', 'Other'];

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private supportService: SupportService,
    private toastService: ToastService
  ) {
    this.helpForm = this.formBuilder.group({
      name: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      issueType: ['Product Issue'],
      subject: ['', [Validators.required, Validators.minLength(4)]],
      message: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  ngOnInit(): void {
    this.authService.getCurrentUser().subscribe(user => {
      if (user) {
        this.helpForm.patchValue({
          name: user.fullName || '',
          email: user.email || ''
        });
      }
    });
  }

  get nameControl() {
    return this.helpForm.get('name');
  }

  get emailControl() {
    return this.helpForm.get('email');
  }

  get issueTypeControl() {
    return this.helpForm.get('issueType');
  }

  get subjectControl() {
    return this.helpForm.get('subject');
  }

  get messageControl() {
    return this.helpForm.get('message');
  }

  submit(): void {
    if (this.helpForm.invalid) {
      this.helpForm.markAllAsTouched();
      return;
    }

    this.clearMessages();
    this.loading = true;

    const payload: SupportRequestPayload = this.helpForm.value;

    this.supportService.submitSupportRequest(payload).subscribe({
      next: response => {
        this.loading = false;
        this.successMessage = response.message || 'Your support request has been submitted successfully.';
        this.toastService.success('Support request submitted successfully');
        this.helpForm.patchValue({
          subject: '',
          message: ''
        });
      },
      error: err => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'Unable to submit your support request. Please try again.';
        this.toastService.error(this.errorMessage);
      }
    });
  }

  private clearMessages(): void {
    this.successMessage = '';
    this.errorMessage = '';
  }
}
