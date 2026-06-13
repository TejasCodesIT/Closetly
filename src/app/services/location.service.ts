import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, Observable, throwError, firstValueFrom } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { LocationModel } from '../models/location.model';
import { environment } from '../../environments/environment';
import { ApiBaseService } from './api-base.service';

const STORAGE_KEY = 'selectedLocation';
const OPENCAGE_API_KEY = environment.opencageApiKey;

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  private readonly locationSubject = new BehaviorSubject<LocationModel | null>(this.loadLocationFromStorage());
  readonly location$: Observable<LocationModel | null> = this.locationSubject.asObservable();

  constructor(private api: ApiBaseService, @Inject(PLATFORM_ID) private platformId: Object) {}

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }

  private loadLocationFromStorage(): LocationModel | null {
    if (!this.isBrowser()) {
      return null;
    }
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      // Fallback to legacy key for existing users
      if (!raw) {
        raw = localStorage.getItem('closetly_location_v1');
      }
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;

      // Support both { lat,lng } and { latitude,longitude } shapes
      const lat = (typeof parsed.lat === 'number') ? parsed.lat : (typeof parsed.latitude === 'number' ? parsed.latitude : null);
      const lng = (typeof parsed.lng === 'number') ? parsed.lng : (typeof parsed.longitude === 'number' ? parsed.longitude : null);
      const city = typeof parsed.city === 'string' ? parsed.city : '';

      if (lat == null || lng == null) return null;

      const normalized: LocationModel = {
        lat,
        lng,
        city,
        state: parsed.state,
        country: parsed.country,
        latitude: lat,
        longitude: lng,
        radius: typeof parsed.radius === 'number' ? parsed.radius : (typeof parsed.radius === 'string' && !isNaN(+parsed.radius) ? +parsed.radius : undefined),
        manuallySelected: !!parsed.manuallySelected
      };

      return normalized;
    } catch (error) {
      console.warn('[LocationService] Failed to load location from storage', error);
    }
    return null;
  }

  private saveLocationToStorage(location: LocationModel): void {
    if (!this.isBrowser()) {
      return;
    }
    try {
      // Ensure stored shape includes both lat/lng and latitude/longitude and metadata
      const toStore = {
        city: location.city,
        state: location.state,
        country: location.country,
        lat: location.lat,
        lng: location.lng,
        latitude: location.latitude ?? location.lat,
        longitude: location.longitude ?? location.lng,
        radius: typeof location.radius === 'number' ? location.radius : undefined,
        manuallySelected: !!location.manuallySelected
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch (error) {
      console.warn('[LocationService] Failed to save location to storage', error);
    }
  }

  // Accept optional options so callers can indicate manual selection and radius
  setLocation(location: LocationModel, options?: { manuallySelected?: boolean; radius?: number }): void {
    const normalized: LocationModel = {
      ...location,
      lat: location.lat ?? location.latitude ?? 0,
      lng: location.lng ?? location.longitude ?? 0,
      latitude: location.latitude ?? location.lat,
      longitude: location.longitude ?? location.lng,
      radius: options?.radius ?? location.radius ?? 25,
      manuallySelected: options?.manuallySelected ?? !!location.manuallySelected
    };

    this.locationSubject.next(normalized);
    this.saveLocationToStorage(normalized);
  }

  clearLocation(): void {
    this.locationSubject.next(null);
    if (!this.isBrowser()) {
      return;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn('[LocationService] Failed to remove location from storage', error);
    }
  }

  getCurrentLocationFromBrowser(): Promise<LocationModel> {
    return new Promise<LocationModel>((resolve, reject) => {
      if (!this.isBrowser() || typeof navigator === 'undefined' || !navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const location = await firstValueFrom(this.reverseGeocode(position.coords.latitude, position.coords.longitude));
            // Browser-detected location is NOT manually selected
            this.setLocation(location, { manuallySelected: false, radius: 20 });
            resolve(location);
          } catch (error) {
            reject(error);
          }
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            reject(new Error('Location permission denied. Please enter location manually.'));
          } else {
            reject(new Error('Failed to retrieve current location.'));
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 1000 * 60 * 5,
          timeout: 1000 * 20
        }
      );
    });
  }

  reverseGeocode(lat: number, lng: number): Observable<LocationModel> {
    const url = `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(lat + "," + lng)}&key=${OPENCAGE_API_KEY}`;
    return this.api.get<any>(url).pipe(
      map(response => {
        const first = response?.results?.[0];
        if (!first) {
          throw new Error('Reverse geocoding failed');
        }
        const comp = first.components || {};
        const city = comp.city || comp.town || comp.village || comp.county || '';
        const state = comp.state; 
        const country = comp.country;
        const location: LocationModel = { lat, lng, city, state, country };
        return location;
      }),
      catchError(err => throwError(() => err))
    );
  }

  searchCity(query: string): Observable<LocationModel> {
    const url = `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(query)}&key=${OPENCAGE_API_KEY}`;
    return this.api.get<any>(url).pipe(
      map(response => {
        const first = response?.results?.[0];
        if (!first) {
          throw new Error('Location search returned no results.');
        }
        const comp = first.components || {};
        const lat = first.geometry?.lat;
        const lng = first.geometry?.lng;
        const city = comp.city || comp.town || comp.village || comp.county || query;
        const state = comp.state;
        const country = comp.country;

        if (!lat || !lng) {
          throw new Error('Geocoding result is missing coordinates.');
        }

        const location: LocationModel = { lat, lng, city, state, country };
        // This is a manual search selection
        this.setLocation(location, { manuallySelected: true, radius: 25 });
        return location;
      }),
      catchError(err => throwError(() => err))
    );
  }
}
