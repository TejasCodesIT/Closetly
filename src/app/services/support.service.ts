import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SupportRequestPayload } from '../models/support-request.model';

export interface SupportResponse {
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class SupportService {
  private apiUrl = `${environment.apiUrl}/api/support`;

  constructor(private http: HttpClient) {}

  submitSupportRequest(payload: SupportRequestPayload): Observable<SupportResponse> {
    return this.http.post<SupportResponse>(this.apiUrl, payload);
  }
}
