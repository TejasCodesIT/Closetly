export interface LocationModel {
  // canonical short names used across app
  lat: number;
  lng: number;
  city: string;
  state?: string;
  country?: string;

  // persisted shape requirements: include both latitude/longitude aliases
  // and additional metadata for persistence and UX
  latitude?: number;
  longitude?: number;
  radius?: number; // in km
  manuallySelected?: boolean;
}
