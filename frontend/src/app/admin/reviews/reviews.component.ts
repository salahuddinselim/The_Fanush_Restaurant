import { AdminShellComponent } from '@app/shared/admin-shell.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService, Review } from '../../core/services/api.service';

@Component({
  selector: 'app-reviews',
  standalone: true,
  imports: [AdminShellComponent, CommonModule],
  templateUrl: './reviews.component.html',
  styleUrl: './reviews.component.scss',
})
export class ReviewsComponent implements OnInit {
  reviews: Review[] = [];
  loading = true;
  error = '';

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getAllReviews().subscribe({
      next: (r) => { this.reviews = r; this.loading = false; },
      error: () => { this.error = 'Could not load reviews.'; this.loading = false; },
    });
  }

  setApproved(review: Review, approved: boolean) {
    this.api.setReviewApproval(review.id, approved).subscribe({
      next: saved => { review.is_approved = saved.is_approved; },
      error: () => { this.error = 'Could not update the review. Please try again.'; },
    });
  }

  get waiting(): number { return this.reviews.filter(r => !r.is_approved).length; }

  delete(id: number) {
    if (!confirm('Delete this review?')) return;
    this.api.deleteReview(id).subscribe({
      next: () => { this.reviews = this.reviews.filter(r => r.id !== id); },
      error: () => { this.error = 'Could not delete the review. Please try again.'; },
    });
  }

  starsArray(n: number): number[] { return Array(Math.max(0, n)); }

  get avgRating(): number {
    if (!this.reviews.length) return 0;
    return this.reviews.reduce((s, r) => s + r.rating, 0) / this.reviews.length;
  }
}
