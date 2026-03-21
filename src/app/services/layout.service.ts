import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LayoutService {
  private sidebarOpenSubject = new BehaviorSubject<boolean>(false);
  private sidebarCollapsedSubject = new BehaviorSubject<boolean>(false);

  sidebarOpen$ = this.sidebarOpenSubject.asObservable();
  sidebarCollapsed$ = this.sidebarCollapsedSubject.asObservable();

  get sidebarOpen(): boolean {
    return this.sidebarOpenSubject.value;
  }

  get sidebarCollapsed(): boolean {
    return this.sidebarCollapsedSubject.value;
  }

  toggleSidebar(): void {
    this.sidebarOpenSubject.next(!this.sidebarOpenSubject.value);
  }

  openSidebar(): void {
    this.sidebarOpenSubject.next(true);
  }

  closeSidebar(): void {
    this.sidebarOpenSubject.next(false);
  }

  toggleSidebarCollapse(): void {
    this.sidebarCollapsedSubject.next(!this.sidebarCollapsedSubject.value);
  }

  setSidebarCollapsed(collapsed: boolean): void {
    this.sidebarCollapsedSubject.next(collapsed);
  }
}
