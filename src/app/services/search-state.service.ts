import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SearchStateService {
  private readonly queryKey = 'closetly_search_query_v1';
  private readonly historyKey = 'closetly_search_history_v1';

  private readonly querySubject = new BehaviorSubject<string>(this.loadQuery());
  readonly query$: Observable<string> = this.querySubject.asObservable();

  private readonly historySubject = new BehaviorSubject<string[]>(this.loadHistory());
  readonly history$: Observable<string[]> = this.historySubject.asObservable();

  private readonly clearSubject = new Subject<void>();

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }
  readonly clear$ = this.clearSubject.asObservable();

  get currentQuery(): string {
    return this.querySubject.value;
  }

  setQuery(query: string): void {
    const normalized = (query ?? '').trim();
    this.querySubject.next(normalized);
    this.saveQuery(normalized);
  }

  commitQueryToHistory(query: string, maxItems: number = 10): void {
    const normalized = (query ?? '').trim();
    if (!normalized) return;

    const current = this.historySubject.value;
    const next = [normalized, ...current.filter(q => q.toLowerCase() !== normalized.toLowerCase())].slice(0, maxItems);
    this.historySubject.next(next);
    this.saveHistory(next);
  }

  clearAll(): void {
    this.setQuery('');
    this.clearSubject.next();
  }

  private loadQuery(): string {
    if (!this.isBrowser()) {
      return '';
    }
    try {
      return localStorage.getItem(this.queryKey) || '';
    } catch {
      return '';
    }
  }

  private saveQuery(value: string): void {
    if (!this.isBrowser()) {
      return;
    }
    try {
      localStorage.setItem(this.queryKey, value);
    } catch {
      // ignore storage failures
    }
  }

  private loadHistory(): string[] {
    if (!this.isBrowser()) {
      return [];
    }
    try {
      const raw = localStorage.getItem(this.historyKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(x => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }

  private saveHistory(value: string[]): void {
    if (!this.isBrowser()) {
      return;
    }
    try {
      localStorage.setItem(this.historyKey, JSON.stringify(value));
    } catch {
      // ignore storage failures
    }
  }
}

