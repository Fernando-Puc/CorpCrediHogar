import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Viewexistence } from './viewexistence';

describe('Viewexistence', () => {
  let component: Viewexistence;
  let fixture: ComponentFixture<Viewexistence>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Viewexistence],
    }).compileComponents();

    fixture = TestBed.createComponent(Viewexistence);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
