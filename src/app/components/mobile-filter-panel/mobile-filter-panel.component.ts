import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-mobile-filter-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mobile-filter-panel.component.html',
  styleUrls: ['./mobile-filter-panel.component.scss']
})
export class MobileFilterPanelComponent {

  @Input() sortBy = '';
  @Input() filterType = '';
  @Input() filterBrand = '';
  @Input() filterSize = '';
  @Input() filterCondition = '';
  @Input() priceMin = '';
  @Input() priceMax = '';

  @Input() filterCategory = '';

  @Input() sortOptions: any[] = [];
  @Input() filterTypes: any[] = [];
  @Input() brandOptions: any[] = [];
  @Input() sizeOptions: any[] = [];
  @Input() conditionOptions: any[] = [];
  @Input() categoryOptions: any[] = [];

  @Output() closePanel = new EventEmitter<void>();
  @Output() applyFilters = new EventEmitter<any>();
  @Output() clearFilters = new EventEmitter<void>();

  onClose(): void {
    this.closePanel.emit();
  }

  onApply(): void {
    this.applyFilters.emit({
      sortBy: this.sortBy,
      filterType: this.filterType,
      filterCategory: this.filterCategory,
      filterBrand: this.filterBrand,
      filterSize: this.filterSize,
      filterCondition: this.filterCondition,
      priceMin: this.priceMin,
      priceMax: this.priceMax
    });
  }

  onClear(): void {
    this.clearFilters.emit();
  }
}