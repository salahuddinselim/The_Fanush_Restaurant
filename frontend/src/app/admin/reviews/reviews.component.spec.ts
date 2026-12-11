import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ApiService, Review } from '../../core/services/api.service';
import { ReviewsComponent } from './reviews.component';

describe('ReviewsComponent', () => {
  let fixture: ComponentFixture<ReviewsComponent>;
  let api: jasmine.SpyObj<ApiService>;
  const review: Review = { id: 3, name: 'Ann', rating: 4, comment: 'Nice', created_at: '2030-01-01T00:00:00', is_approved: false };
  const button = (label: string) =>
    [...fixture.nativeElement.querySelectorAll('tbody button')].find((b: any) => b.textContent.trim() === label) as HTMLButtonElement;

  beforeEach(() => {
    api = jasmine.createSpyObj<ApiService>('ApiService', ['getAllReviews', 'setReviewApproval', 'deleteReview']);
    api.getAllReviews.and.returnValue(of([{ ...review }]));
    TestBed.configureTestingModule({ imports: [ReviewsComponent], providers: [provideRouter([]), { provide: ApiService, useValue: api }] });
    fixture = TestBed.createComponent(ReviewsComponent);
    fixture.detectChanges();
  });

  it('lists a new review as waiting, then approves it', () => {
    expect(fixture.nativeElement.textContent).toContain('1 waiting for approval');
    api.setReviewApproval.and.returnValue(of({ ...review, is_approved: true }));
    button('Approve').click();
    fixture.detectChanges();
    expect(api.setReviewApproval).toHaveBeenCalledWith(3, true);
    expect(fixture.nativeElement.textContent).toContain('0 waiting for approval');
    expect(button('Hide')).toBeTruthy();
  });

  it('keeps the review waiting and says so when approval fails', () => {
    api.setReviewApproval.and.returnValue(throwError(() => new Error('down')));
    button('Approve').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Could not update the review');
    expect(button('Approve')).toBeTruthy();
  });
});
