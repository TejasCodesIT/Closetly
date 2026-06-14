import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LayoutService {
  // Sidebar visibility (open/closed)
  private sidebarOpenSubject = new BehaviorSubject<boolean>(false);
  
  // Sidebar collapse state (expanded/icons-only)
  private sidebarCollapsedSubject = new BehaviorSubject<boolean>(false);
  
  // Sidebar pin state (pinned/unpinned)
  private sidebarPinnedSubject = new BehaviorSubject<boolean>(true);

  // Observable streams
  sidebarOpen$ = this.sidebarOpenSubject.asObservable();
  sidebarCollapsed$ = this.sidebarCollapsedSubject.asObservable();
  isPinned$ = this.sidebarPinnedSubject.asObservable();

  // Getters
  get sidebarOpen(): boolean {
    return this.sidebarOpenSubject.value;
  }

  get sidebarCollapsed(): boolean {
    return this.sidebarCollapsedSubject.value;
  }

  get isPinned(): boolean {
    return this.sidebarPinnedSubject.value;
  }

  /**
   * Toggle sidebar visibility (open/closed)
   */
  toggleSidebar(): void {
    this.sidebarOpenSubject.next(!this.sidebarOpenSubject.value);
  }

  /**
   * Open sidebar
   */
  openSidebar(): void {
    this.sidebarOpenSubject.next(true);
  }

  /**
   * Close sidebar
   */
  closeSidebar(): void {
    this.sidebarOpenSubject.next(false);
  }

  /**
   * Toggle sidebar collapse state (expand/collapse icons)
   */
  toggleSidebarCollapse(): void {
    this.sidebarCollapsedSubject.next(!this.sidebarCollapsedSubject.value);
  }

  /**
   * Set sidebar collapse state
   */
  setSidebarCollapsed(collapsed: boolean): void {
    this.sidebarCollapsedSubject.next(collapsed);
  }

  /**
   * Toggle pin state
   */
  togglePin(): void {
    this.sidebarPinnedSubject.next(!this.sidebarPinnedSubject.value);
  }

  /**
   * Set pin state
   */
  setPinned(pinned: boolean): void {
    this.sidebarPinnedSubject.next(pinned);
  }
}
