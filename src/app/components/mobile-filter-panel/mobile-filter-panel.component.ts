import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-mobile-filter-panel',
  imports: [CommonModule, FormsModule],
  templateUrl: './mobile-filter-panel.component.html',
  styleUrl: './mobile-filter-panel.component.scss'
})
export class MobileFilterPanelComponent {
  @Input() sortBy = '';
  @Input() filterType = '';
  @Input() filterBrand = '';
  @Input() filterSize = '';
  @Input() filterCondition = '';
  @Input() priceMin = '';
  @Input() priceMax = '';
  @Input() sortOptions: any[] = [];
  @Input() filterTypes: any[] = [];
  @Input() brandOptions: any[] = [];
  @Input() sizeOptions: any[] = [];
  @Input() conditionOptions: any[] = [];

  @Output() closePanel = new EventEmitter<void>();
  @Output() applyFilters = new EventEmitter<void>();
  @Output() clearFilters = new EventEmitter<void>();
  @Output() filtersChange = new EventEmitter<void>();

  onClose(): void {
    this.closePanel.emit();
  }

  onApply(): void {
    this.applyFilters.emit();
  }

  onClear(): void {
    this.clearFilters.emit();
  }

  onFilterChange(): void {
    this.filtersChange.emit();
  }
}
