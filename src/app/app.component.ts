import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './components/header/header.component';
import { FooterComponent } from './components/footer/footer.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements AfterViewInit, OnDestroy {
  title = 'closetly';

  @ViewChild('appFooter', { read: ElementRef }) footerRef?: ElementRef<HTMLElement>;
  private resizeObserver?: ResizeObserver;

  private updateFooterHeight = (): void => {
    const height = this.footerRef?.nativeElement.getBoundingClientRect().height || 0;
    document.documentElement.style.setProperty('--footer-height', `${height}px`);
  };

  ngAfterViewInit(): void {
    if (!this.footerRef) {
      return;
    }

    // Initial set
    this.updateFooterHeight();

    // Watch for footer size changes
    this.resizeObserver = new ResizeObserver(() => this.updateFooterHeight());
    this.resizeObserver.observe(this.footerRef.nativeElement);

    // Also update on window resize to cover layout shifts
    window.addEventListener('resize', this.updateFooterHeight);
  }

  ngOnDestroy(): void {
    if (this.resizeObserver && this.footerRef) {
      this.resizeObserver.unobserve(this.footerRef.nativeElement);
    }
    window.removeEventListener('resize', this.updateFooterHeight);
  }
}
