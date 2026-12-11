import { IconComponent } from '@app/shared/icon.component';
import { Component, OnInit, AfterViewInit, OnDestroy, PLATFORM_ID, TransferState, inject, HostListener, makeStateKey } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { API_URL, ApiService, Config, MenuCategory, MenuItem, GalleryImage, BusinessHour, Review } from '../../core/services/api.service';
import { PublicPage } from '../../core/seo/pages';
import { socialLinks } from '../../core/seo/schema';
import { SeoService } from '../../core/seo/seo.service';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

interface PageData {
  config: Config;
  categories: MenuCategory[];
  gallery: GalleryImage[];
  hours: BusinessHour[];
  reviews: Review[];
}

type Section = 'about' | 'gallery' | 'menu' | 'features' | 'visit' | 'contact' | 'reservation' | 'reviews';

const PAGE_SECTIONS: Record<PublicPage, Section[]> = {
  home: ['about', 'gallery', 'menu', 'features', 'visit', 'contact', 'reservation', 'reviews'],
  menu: ['menu', 'contact'],
  book: ['reservation', 'visit'],
  visit: ['visit', 'contact'],
};

// Where a section lives when the current page does not include it.
const SECTION_ROUTES: Record<string, string> = { menu: '/menu', reservation: '/book', visit: '/visit' };

/** The restaurant's local time, whatever the visitor's time zone. Read it with the getUTC* methods. */
const perthNow = () => new Date(Date.now() + 8 * 60 * 60 * 1000);
const mondayIndex = (sundayIndex: number) => (sundayIndex + 6) % 7;

const SNAPSHOT_KEY = makeStateKey<PageData>('page-home');

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [IconComponent, CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private sanitizer = inject(DomSanitizer);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private seo = inject(SeoService);
  private transferState = inject(TransferState);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private fragmentHandled = false;
  readonly page: PublicPage = this.route.snapshot.data['page'] ?? 'home';
  private observer?: IntersectionObserver;
  private catObserver?: IntersectionObserver;

  config: Config = {};
  categories: MenuCategory[] = [];
  gallery: GalleryImage[] = [];
  hours: BusinessHour[] = [];
  activeCatId = 0;
  mobileMenuOpen = false;
  submitted = false;
  submitError = '';
  submitting = false;
  bookingReference = '';
  reviews: Review[] = [];
  reviewSubmitted = false;
  reviewError = '';
  reviewSubmitting = false;
  year = new Date().getFullYear();
  readonly minDate = perthNow().toISOString().split('T')[0];
  navScrolled = false;
  searchQuery = '';
  searchSuggestions: string[] = [];
  showSuggestions = false;
  selectedMenuItem: MenuItem | null = null;
  selectedGalleryImage: GalleryImage | null = null;
  lightboxIndex = 0;
  menuImageLoaded: Record<number, boolean> = {};

  readonly partySizes = [1, 2, 3, 4, 5, 6, 7, 8];
  readonly timeSlots = [
    '11:30', '12:00', '12:30', '13:00', '13:30',
    '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30'
  ];

  readonly HERO_FALLBACK = 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1920&q=85';
  readonly ABOUT_IMGS = ['restaurant-table-spread', 'garlic-prawns-rice', 'sharing-platter'].map(n => `/static/photos/${n}.webp`);

  // Same photos as the seeded gallery, shown if every gallery photo is removed or hidden.
  readonly DEFAULT_GALLERY: GalleryImage[] = [
    ['dining-room', 'Our counter and dining room'],
    ['sharing-platter', 'A platter to share'],
    ['garlic-prawns-rice', 'Garlic prawns with rice'],
  ].map(([photo, caption], i) => ({ id: 101 + i, image_url: `/static/photos/${photo}.webp`, caption, is_active: true, display_order: i + 1 }));

  form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    date: ['', Validators.required],
    time: ['', Validators.required],
    party_size: [2, [Validators.required, Validators.min(1)]],
    notes: [''],
  });

  reviewForm = this.fb.group({
    name: ['', Validators.required],
    rating: [5],
    comment: [''],
  });

  has(section: Section) { return PAGE_SECTIONS[this.page].includes(section); }

  ngOnInit() {
    this.seo.setPage(this.page);
    if (this.isBrowser) this.searchQuery = this.route.snapshot.queryParamMap.get('q') ?? '';

    // Show the prerendered data straight away, then refetch so edits made since the build appear.
    const snapshot = this.transferState.get(SNAPSHOT_KEY, null);
    if (snapshot) {
      this.transferState.remove(SNAPSHOT_KEY);
      this.applyData(snapshot);
    }

    const homeRequest = typeof this.api.getPageHome === 'function'
      ? this.api.getPageHome()
      : forkJoin({
          config: this.api.getConfig().pipe(catchError(() => of({} as Config))),
          categories: this.api.getCategories().pipe(catchError(() => of([] as MenuCategory[]))),
          gallery: this.api.getGallery().pipe(catchError(() => of([] as GalleryImage[]))),
          hours: this.api.getHours().pipe(catchError(() => of([] as BusinessHour[]))),
          reviews: of([] as Review[]),
        });

    homeRequest.pipe(
      catchError(() =>
        forkJoin({
          config: this.api.getConfig().pipe(catchError(() => of({} as Config))),
          categories: this.api.getCategories().pipe(catchError(() => of([] as MenuCategory[]))),
          gallery: this.api.getGallery().pipe(catchError(() => of([] as GalleryImage[]))),
          hours: this.api.getHours().pipe(catchError(() => of([] as BusinessHour[]))),
          reviews: this.api.getReviews().pipe(catchError(() => of([] as Review[]))),
        })
      )
    ).subscribe((response: Partial<PageData>) => {
      const data: PageData = {
        config: response.config ?? {},
        categories: response.categories ?? [],
        gallery: response.gallery ?? [],
        hours: response.hours ?? [],
        reviews: response.reviews ?? [],
      };
      if (!this.isBrowser) this.transferState.set(SNAPSHOT_KEY, data);
      // An empty menu means the refetch failed, so the snapshot is the better answer.
      if (snapshot && (!data.categories.length || JSON.stringify(data) === JSON.stringify(snapshot))) return;
      this.applyData(data);
    });
  }

  private applyData({ config, categories, gallery, hours, reviews }: PageData) {
    this.config = config;
    this.categories = categories;
    if (this.categories.length) this.activeCatId = this.categories[0].id;
    this.gallery = gallery.length ? gallery : this.DEFAULT_GALLERY;
    this.hours = hours;
    this.reviews = reviews;
    this.seo.setStructuredData(this.page, config, hours, categories);
    if (!this.isBrowser) return;
    // 250ms gives Angular two CD cycles to render *ngFor items into DOM.
    setTimeout(() => {
      this.scrollToFragment();
      this.setupCatObserver();
      document.querySelectorAll('.reveal:not(.revealed), .reveal-left:not(.revealed), .reveal-right:not(.revealed), .reveal-scale:not(.revealed)')
        .forEach(el => this.observer?.observe(el));
      // Fix cached-image race: if the browser already loaded an image before
      // the (load) event listener was attached, the event never fires.
      document.querySelectorAll<HTMLImageElement>('.card-img-wrap img').forEach(img => {
        if (img.complete && img.naturalWidth > 0) {
          const id = Number((img.closest('[data-item-id]') as HTMLElement)?.dataset['itemId']);
          if (id) this.menuImageLoaded[id] = true;
        }
      });
    }, 250);
  }

  // A link such as /#reviews only lands correctly once the sections above it have rendered.
  private scrollToFragment() {
    const fragment = this.route.snapshot.fragment;
    if (!fragment || this.fragmentHandled) return;
    this.fragmentHandled = true;
    document.getElementById(fragment)?.scrollIntoView({ block: 'start' });
  }

  private scrollHandler = () => { this.navScrolled = window.scrollY > 60; };

  ngAfterViewInit() {
    if (!this.isBrowser) return;
    window.addEventListener('scroll', this.scrollHandler, { passive: true });
    this.observer = new IntersectionObserver(
      entries => entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('revealed');
          this.observer?.unobserve(e.target);
        }
      }),
      { threshold: 0.05 }
    );
    document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale')
      .forEach(el => this.observer!.observe(el));
  }

  private scheduleCatObserverRefresh() {
    setTimeout(() => this.setupCatObserver(), 0);
  }

  private setupCatObserver() {
    this.catObserver?.disconnect();
    this.catObserver = new IntersectionObserver(
      entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            const id = parseInt(e.target.id.replace('cat-', ''), 10);
            if (!isNaN(id)) this.activeCatId = id;
          }
        });
      },
      { threshold: 0.25, rootMargin: '-80px 0px -60% 0px' }
    );
    this.categories.forEach(cat => {
      const el = document.getElementById('cat-' + cat.id);
      if (el) this.catObserver!.observe(el);
    });
  }

  ngOnDestroy() {
    if (!this.isBrowser) return;
    window.removeEventListener('scroll', this.scrollHandler);
    this.observer?.disconnect();
    this.catObserver?.disconnect();
  }

  get allItems() {
    return this.categories.flatMap(c => c.items);
  }

  get filteredCategories() {
    if (!this.searchQuery.trim()) return this.categories;
    const q = this.searchQuery.toLowerCase();
    return this.categories.map(c => ({
      ...c, items: c.items.filter(i => i.name.toLowerCase().includes(q) || (i.description || '').toLowerCase().includes(q))
    })).filter(c => c.items.length > 0);
  }

  onSearchInput(value: string) {
    this.searchQuery = value;
    if (value.trim().length > 1) {
      this.searchSuggestions = this.allItems
        .filter(i => i.name.toLowerCase().includes(value.toLowerCase()))
        .map(i => i.name).slice(0, 6);
      this.showSuggestions = this.searchSuggestions.length > 0;
    } else {
      this.searchSuggestions = [];
      this.showSuggestions = false;
    }
    this.scheduleCatObserverRefresh();
  }

  selectSuggestion(name: string) {
    this.searchQuery = name;
    this.showSuggestions = false;
    this.scrollTo('menu');
    this.scheduleCatObserverRefresh();
  }

  clearSearch() {
    this.searchQuery = '';
    this.showSuggestions = false;
    this.searchSuggestions = [];
    this.scheduleCatObserverRefresh();
  }

  hideSearchSuggestions() {
    setTimeout(() => { this.showSuggestions = false; }, 200);
  }

  get logoUrl() {
    const url = this.config['logo_url'];
    return url ? this.resolveImageUrl(url) : '';
  }
  get name() { return this.config['restaurant_name'] || 'The Fanus Restaurant'; }
  get tagline() { return this.config['tagline'] || 'Honest Italian cooking, made fresh every day.'; }
  get description() { return this.config['description'] || 'Pasta, risotto, burgers and grill classics served in the heart of Gosnells.'; }
  get address() { return this.config['address'] || '2310 Albany Hwy, Gosnells WA 6110'; }
  get phone() { return this.config['phone'] || '+61 411 074 381'; }
  get email() { return this.config['email'] || ''; }
  get heroImg() {
    const url = this.config['hero_image_url'];
    const resolved = url ? this.resolveImageUrl(url) : this.HERO_FALLBACK;
    return this.optimizeUnsplashUrl(resolved, 1200, 85);
  }

  get heroImgMobile() {
    const url = this.config['hero_image_url'];
    const resolved = url ? this.resolveImageUrl(url) : this.HERO_FALLBACK;
    return this.optimizeUnsplashUrl(resolved, 800, 80);
  }
  get locationLabel() { return this.config['location_label'] || 'Gosnells · Western Australia'; }
  get ctaText() { return this.config['cta_text'] || 'Call to Order'; }
  get social() { return socialLinks(this.config); }
  get parkingInfo() { return this.config['parking_info'] || ''; }

  get directionsUrl() {
    const dest = encodeURIComponent(this.address);
    return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
  }

  get mapEmbedUrl(): SafeResourceUrl {
    // OpenStreetMap embed — no API key needed, works reliably
    // Coordinates for 2310 Albany Hwy, Gosnells WA 6110
    const lat = -32.0734, lon = 116.0045;
    const bbox = `${lon - 0.008},${lat - 0.006},${lon + 0.008},${lat + 0.006}`;
    const url = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  dayName(h: BusinessHour) { return DAYS[h.day_of_week]; }

  isToday(h: BusinessHour): boolean {
    if (!this.isBrowser) return false;
    return h.day_of_week === mondayIndex(perthNow().getUTCDay());
  }

  get openStatus(): { isOpen: boolean; label: string; detail: string } {
    // "Open now" depends on the current time, so it must not be baked into prerendered HTML.
    if (!this.isBrowser) return { isOpen: false, label: 'Opening hours', detail: 'See Visit & Hours' };
    if (!this.hours.length) return { isOpen: true, label: 'Open Today', detail: 'Serving fresh lunch & dinner' };
    const now = perthNow();
    const day = mondayIndex(now.getUTCDay());
    const todayHour = this.hours.find(h => h.day_of_week === day);
    if (!todayHour || todayHour.is_closed || !todayHour.open_time || !todayHour.close_time) {
      return { isOpen: false, label: 'Closed Today', detail: this.nextOpening(day) };
    }
    const currentMins = now.getUTCHours() * 60 + now.getUTCMinutes();
    const [openH, openM] = todayHour.open_time.split(':').map(Number);
    const [closeH, closeM] = todayHour.close_time.split(':').map(Number);
    const openMins = openH * 60 + openM;
    const closeMins = closeH * 60 + closeM;

    if (currentMins >= openMins && currentMins < closeMins) {
      return { isOpen: true, label: 'Open Now', detail: `Kitchen open until ${todayHour.close_time}` };
    } else if (currentMins < openMins) {
      return { isOpen: false, label: 'Opening Today', detail: `Doors open at ${todayHour.open_time}` };
    } else {
      return { isOpen: false, label: 'Closed for the night', detail: this.nextOpening(day) };
    }
  }

  private nextOpening(today: number): string {
    for (let i = 1; i <= 7; i++) {
      const next = this.hours.find(h => h.day_of_week === (today + i) % 7);
      if (next && !next.is_closed && next.open_time) {
        return `Reopens ${i === 1 ? 'tomorrow' : DAYS[next.day_of_week]} at ${next.open_time}`;
      }
    }
    return 'Please call for opening times';
  }

  /** Opening hours for the date picked in the booking form, if any. */
  private get bookingDay(): BusinessHour | undefined {
    const date = this.form.value.date;
    return date ? this.hours.find(h => h.day_of_week === mondayIndex(new Date(date + 'T00:00:00Z').getUTCDay())) : undefined;
  }

  get closedDayMessage(): string {
    const day = this.bookingDay;
    return day?.is_closed ? `We're closed on ${DAYS[day.day_of_week]}s. Please choose another day.` : '';
  }

  get availableTimeSlots(): string[] {
    const day = this.bookingDay;
    if (!day) return this.timeSlots;
    if (day.is_closed) return [];
    return this.timeSlots.filter(t => (!day.open_time || t >= day.open_time) && (!day.close_time || t < day.close_time));
  }

  get displayGallery(): GalleryImage[] {
    const active = this.gallery.filter(g => g.is_active);
    return active.length ? active : this.DEFAULT_GALLERY;
  }

  get displayReviews(): Review[] {
    return this.reviews;
  }

  get averageRating(): number {
    const revs = this.displayReviews;
    if (!revs.length) return 0;
    const sum = revs.reduce((acc, r) => acc + r.rating, 0);
    return Math.round((sum / revs.length) * 10) / 10;
  }

  ratingCount(star: number): number {
    return this.displayReviews.filter(r => r.rating === star).length;
  }

  ratingPercent(star: number): number {
    const total = this.displayReviews.length;
    if (!total) return 0;
    return Math.round((this.ratingCount(star) / total) * 100);
  }

  getItemTags(item: MenuItem): { label: string; icon: string; cssClass: string }[] {
    const tags: { label: string; icon: string; cssClass: string }[] = [];
    // Only label a dish vegetarian when its own name says so: guessing from ingredients mislabels meat dishes.
    if (/\b(veggie|vegetarian)\b/i.test(item.name)) {
      tags.push({ label: 'Vegetarian', icon: 'lucide:leaf', cssClass: 'badge-veg' });
    }
    if (/\b(chill?i|spicy|arr?abb?iata)\b/i.test(`${item.name} ${item.description || ''}`)) {
      tags.push({ label: 'Spicy', icon: 'lucide:flame', cssClass: 'badge-spicy' });
    }
    return tags;
  }

  scrollTo(id: string) {
    this.mobileMenuOpen = false;
    const isHome = this.page === 'home';
    const el = id === 'top' && !isHome ? null : document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (!isHome) {
      this.openSection(id);
    }
  }

  private openSection(id: string) {
    if (id === 'top') {
      this.router.navigate(['/']);
    } else if (!SECTION_ROUTES[id]) {
      this.router.navigate(['/'], { fragment: id });
    } else {
      const q = id === 'menu' && this.searchQuery ? this.searchQuery : null;
      this.router.navigate([SECTION_ROUTES[id]], { queryParams: { q } });
    }
  }

  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  scrollToCat(cat: MenuCategory) {
    if (!this.has('menu')) {
      this.router.navigate(['/menu'], { fragment: 'cat-' + cat.id });
      return;
    }
    this.activeCatId = cat.id;
    document.getElementById('cat-' + cat.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => {
      const btn = document.querySelector(`.cat-scroll-track button.active`) as HTMLElement;
      btn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }, 50);
  }

  getCategoryIcon(categoryName: string): string {
    const key = categoryName.toLowerCase();
    if (key.includes('pizza'))  return 'lucide:pizza';
    if (key.includes('pasta'))  return 'lucide:utensils-crossed';
    if (key.includes('burger')) return 'lucide:sandwich';
    if (key.includes('salad'))  return 'lucide:salad';
    if (key.includes('drink') || key.includes('juice') || key.includes('smoothie')) return 'lucide:glass-water';
    if (key.includes('coffee')) return 'lucide:coffee';
    if (key.includes('dessert') || key.includes('cake')) return 'lucide:cake';
    if (key.includes('chicken') || key.includes('grill') || key.includes('bbq') || key.includes('steak')) return 'lucide:flame';
    return 'lucide:utensils';
  }

  onMenuImageLoad(itemId: number) {
    this.menuImageLoaded[itemId] = true;
  }

  onMenuImageError(itemId: number) {
    this.menuImageLoaded[itemId] = false;
  }

  get menuItemCount() {
    return new Set(this.allItems.map(i => i.name)).size; // "Most Ordered" repeats dishes
  }

  private optimizeUnsplashUrl(url: string, w = 400, q = 65): string {
    if (!url.includes('images.unsplash.com')) return url;
    return url.split('?')[0] + `?auto=format&fit=crop&w=${w}&q=${q}`;
  }

  /** The dish's own photo, or '' so the page shows an icon instead of a picture of some other dish. */
  menuItemImage(item: MenuItem): string {
    return item.image_url ? this.optimizeUnsplashUrl(this.resolveImageUrl(item.image_url)) : '';
  }

  resolveImageUrl(url: string): string {
    if (/^https?:\/\//i.test(url) || url.startsWith('//') || url.startsWith('data:')) return url;
    // While prerendering, API_URL is the build machine's address; the public site is same-origin.
    const base = this.isBrowser ? API_URL : '';
    return url.startsWith('/') ? `${base}${url}` : `${base}/${url}`;
  }

  @HostListener('document:keydown.escape')
  onEscapeKey() {
    if (this.selectedMenuItem) this.closeMenuItem();
    if (this.selectedGalleryImage) this.closeLightbox();
  }

  openMenuItem(item: MenuItem) {
    this.selectedMenuItem = item;
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      (document.querySelector('.item-modal-close') as HTMLElement)?.focus();
    }, 50);
  }

  closeMenuItem() {
    this.selectedMenuItem = null;
    document.body.style.overflow = '';
  }

  openLightbox(img: GalleryImage, index: number) {
    this.selectedGalleryImage = img;
    this.lightboxIndex = index;
    document.body.style.overflow = 'hidden';
  }

  closeLightbox() {
    this.selectedGalleryImage = null;
    document.body.style.overflow = '';
  }

  prevLightbox() {
    const list = this.displayGallery;
    this.lightboxIndex = (this.lightboxIndex - 1 + list.length) % list.length;
    this.selectedGalleryImage = list[this.lightboxIndex];
  }

  nextLightbox() {
    const list = this.displayGallery;
    this.lightboxIndex = (this.lightboxIndex + 1) % list.length;
    this.selectedGalleryImage = list[this.lightboxIndex];
  }

  setPartySize(size: number) {
    this.form.patchValue({ party_size: size });
  }

  setTimeSlot(time: string) {
    this.form.patchValue({ time });
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      setTimeout(() => {
        const el = document.querySelector<HTMLElement>('.res-form input.field-error, .res-form select.field-error');
        el?.focus();
      }, 50);
      return;
    }
    this.submitError = this.closedDayMessage;
    if (this.submitError) return;
    this.submitting = true;
    this.api.createReservation(this.form.value).subscribe({
      next: reservation => {
        this.submitted = true;
        this.submitting = false;
        this.bookingReference = `FAN-${reservation.id}`;
      },
      error: err => {
        // The API explains closed days and times in plain words; anything else gets the generic message.
        const detail = err?.status === 422 && typeof err.error?.detail === 'string' ? err.error.detail : '';
        this.submitError = detail || 'Something went wrong. Please call us directly on ' + this.phone;
        this.submitting = false;
      },
    });
  }

  setRating(n: number) { this.reviewForm.patchValue({ rating: n }); }

  starsArray(n: number): number[] { return Array(Math.max(0, n)); }

  submitReview() {
    const { name, rating, comment } = this.reviewForm.value;
    if (!name || !rating) {
      this.reviewForm.markAllAsTouched();
      return;
    }
    this.reviewSubmitting = true;
    this.reviewError = '';
    this.api.createReview({ name: name!, rating: rating!, comment: comment || undefined }).subscribe({
      next: () => {
        this.reviewSubmitted = true;
        this.reviewSubmitting = false;
      },
      error: () => {
        this.reviewError = 'Could not send your review. Please try again.';
        this.reviewSubmitting = false;
      },
    });
  }
}
