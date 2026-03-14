import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListNewItemComponent } from './list-new-item.component';

describe('ListNewItemComponent', () => {
  let component: ListNewItemComponent;
  let fixture: ComponentFixture<ListNewItemComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListNewItemComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListNewItemComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
