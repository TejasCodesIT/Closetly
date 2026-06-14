import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MobileFilterPanelComponent } from './mobile-filter-panel.component';

describe('MobileFilterPanelComponent', () => {
  let component: MobileFilterPanelComponent;
  let fixture: ComponentFixture<MobileFilterPanelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MobileFilterPanelComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MobileFilterPanelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
