import { HttpClient } from '@angular/common/http';
import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { Observable } from 'rxjs';
import { SupportRequestPayload } from '../models/support-request.model';
import { ApiBaseService } from './api-base.service';

export interface SupportResponse {
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class SupportService extends ApiBaseService {
  protected resource = 'support';

  constructor(
    http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    super(http, platformId);
  }

  submitSupportRequest(payload: SupportRequestPayload): Observable<SupportResponse> {
    return this.post<SupportResponse>(`${this.resource}`, payload);
  }
}
