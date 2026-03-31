import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, throwError, firstValueFrom } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { LocationModel } from '../models/location.model';
import { environment } from '../../environments/environment';

const STORAGE_KEY = 'closetly_location_v1';
const OPENCAGE_API_KEY = environment.opencageApiKey;

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  private readonly locationSubject = new BehaviorSubject<LocationModel | null>(this.loadLocationFromStorage());
  readonly location$: Observable<LocationModel | null> = this.locationSubject.asObservable();

  constructor(private http: HttpClient) {}

  private loadLocationFromStorage(): LocationModel | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number' && typeof parsed.city === 'string') {
        return parsed;
      }
    } catch (error) {
      console.warn('[LocationService] Failed to load location from storage', error);
    }
    return null;
  }

  private saveLocationToStorage(location: LocationModel): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(location));
    } catch (error) {
      console.warn('[LocationService] Failed to save location to storage', error);
    }
  }

  setLocation(location: LocationModel): void {
    this.locationSubject.next(location);
    this.saveLocationToStorage(location);
  }

  clearLocation(): void {
    this.locationSubject.next(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn('[LocationService] Failed to remove location from storage', error);
    }
  }

  getCurrentLocationFromBrowser(): Promise<LocationModel> {
    return new Promise<LocationModel>((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const location = await firstValueFrom(this.reverseGeocode(position.coords.latitude, position.coords.longitude));
            this.setLocation(location);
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
    return this.http.get<any>(url).pipe(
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
    return this.http.get<any>(url).pipe(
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
        this.setLocation(location);
        return location;
      }),
      catchError(err => throwError(() => err))
    );
  }
}
