import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { Subscription } from 'rxjs';
import { LocationService } from '../../services/location.service';
import { LocationModel } from '../../models/location.model';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-location-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './location-modal.component.html',
  styleUrls: ['./location-modal.component.scss']
})
export class LocationModalComponent implements OnInit, OnDestroy {
  @Input() open = false;

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }
  @Output() close = new EventEmitter<void>();
  @Output() locationChange = new EventEmitter<LocationModel>();

  selectedLocation: LocationModel | null = null;
  locationSearchControl = new FormControl<string>('', { nonNullable: true });
  locationError = '';
  locationHistory: LocationModel[] = [];

  private readonly subs = new Subscription();

  constructor(
    private locationService: LocationService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.subs.add(
      this.locationService.location$.subscribe(location => {
        this.selectedLocation = location;
        this.locationError = '';
      })
    );
    this.loadLocationHistory();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  closeModal(): void {
    this.close.emit();
  }

  useCurrentLocation(): void {
    this.locationService.getCurrentLocationFromBrowser()
      .then(location => {
        // getCurrentLocationFromBrowser already sets the location (not manuallySelected)
        this.locationChange.emit(location);
        this.locationError = '';
        this.toast.success('Location updated successfully');
        this.closeModal();
      })
      .catch(error => {
        this.locationError = error?.message || 'Unable to use current location';
      });
  }

  searchLocation(): void {
    const query = this.locationSearchControl.value?.trim();
    if (!query) {
      this.locationError = 'Please enter a city name';
      return;
    }

    this.locationService.searchCity(query).subscribe({
      next: location => {
        // searchCity marks the location as manuallySelected and saves it
        this.locationChange.emit(location);
        this.locationError = '';
        this.locationSearchControl.setValue('');
        this.saveLocationHistory(location);
        this.toast.success('Location updated successfully');
        this.closeModal();
      },
      error: err => {
        this.locationError = err?.message || 'City search failed';
      }
    });
  }

  selectRecentLocation(location: LocationModel): void {
    // Selecting from history is a manual selection
    this.locationService.setLocation(location, { manuallySelected: true, radius: location.radius ?? 25 });
    this.locationChange.emit(location);
    this.toast.success('Location updated successfully');
    this.closeModal();
  }

  clearLocation(): void {
    this.locationService.clearLocation();
    this.selectedLocation = null;
    this.closeModal();
  }

  private loadLocationHistory(): void {
    if (!this.isBrowser()) {
      this.locationHistory = [];
      return;
    }
    try {
      const raw = localStorage.getItem('closetly_location_history_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.locationHistory = parsed;
        }
      }
    } catch {
      this.locationHistory = [];
    }
  }

  private saveLocationHistory(location: LocationModel): void {
    const existing = this.locationHistory.filter(l => l.city.toLowerCase() !== location.city.toLowerCase());
    this.locationHistory = [location, ...existing].slice(0, 5);
    if (!this.isBrowser()) {
      return;
    }
    try {
      localStorage.setItem('closetly_location_history_v1', JSON.stringify(this.locationHistory));
    } catch {
      // ignore
    }
  }
}
