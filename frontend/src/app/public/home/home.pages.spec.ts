import { PLATFORM_ID, TransferState, makeStateKey } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { HomeComponent } from './home.component';

const item = { id: 10, category_id: 1, name: 'Ragu', description: null, price: 20, image_url: '/static/x.jpg', is_available: true, display_order: 0 };
const data = (price = 20) => ({
  config: { restaurant_name: 'Test Kitchen' },
  categories: [{ id: 1, name: 'Pasta', display_order: 0, is_active: true, items: [{ ...item, price }] }],
  gallery: [],
  hours: [{ id: 1, day_of_week: 1, open_time: '10:30', close_time: '21:00', is_closed: false }],
  reviews: [],
});

function setup(page: string, options: { query?: Record<string, string>; api?: Partial<ApiService>; server?: boolean; snapshot?: object } = {}) {
  const api = options.api ?? { getPageHome: () => of(data()) };
  TestBed.configureTestingModule({
    imports: [HomeComponent],
    providers: [
      provideRouter([]),
      { provide: ApiService, useValue: api },
      { provide: ActivatedRoute, useValue: { snapshot: { data: { page }, fragment: null, queryParamMap: convertToParamMap(options.query ?? {}) } } },
      ...(options.server ? [{ provide: PLATFORM_ID, useValue: 'server' }] : []),
    ],
  });
  if (options.snapshot) TestBed.inject(TransferState).set(makeStateKey<object>('page-home'), options.snapshot);
  const fixture = TestBed.createComponent(HomeComponent);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
}

describe('HomeComponent pages', () => {
  const expected: Record<string, string[]> = {
    home: ['about', 'gallery', 'menu', 'visit', 'contact', 'reservation', 'reviews'],
    menu: ['menu', 'contact'],
    book: ['visit', 'reservation'],
    visit: ['visit', 'contact'],
  };

  for (const [page, sections] of Object.entries(expected)) {
    it(`${page} renders one h1 and only its own sections`, () => {
      const { el } = setup(page);
      expect(el.querySelectorAll('h1').length).toBe(1);
      const rendered = Array.from(el.querySelectorAll('main > section[id]')).map(s => s.id);
      expect(rendered).toEqual(sections);
    });
  }

  it('opens the page that holds a section missing from the current page', () => {
    const { component } = setup('visit');
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    component.scrollTo('reservation');
    expect(navigate).toHaveBeenCalledWith(['/book'], { queryParams: { q: null } });
    component.scrollTo('reviews');
    expect(navigate).toHaveBeenCalledWith(['/'], { fragment: 'reviews' });
    component.scrollTo('top');
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('carries a dish search over to the menu page', () => {
    const { component } = setup('book');
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    component.selectSuggestion('Ragu');
    expect(navigate).toHaveBeenCalledWith(['/menu'], { queryParams: { q: 'Ragu' } });
  });

  it('applies the search from the URL on the menu page', () => {
    expect(setup('menu', { query: { q: 'Ragu' } }).component.searchQuery).toBe('Ragu');
  });

  it('replaces the prerendered snapshot with newer API data', () => {
    const { component } = setup('menu', { snapshot: data(15) });
    expect(component.categories[0].items[0].price).toBe(20);
  });

  it('keeps the prerendered snapshot when the API is unreachable', () => {
    const fail = () => throwError(() => new Error('offline'));
    const { component } = setup('menu', {
      snapshot: data(15),
      api: { getPageHome: fail, getConfig: fail, getCategories: fail, getGallery: fail, getHours: fail, getReviews: fail },
    });
    expect(component.categories[0].items[0].price).toBe(15);
    expect(component.hours.length).toBe(1);
  });

  it('does not bake time-dependent text or API hostnames into server HTML', () => {
    const { component } = setup('home', { server: true });
    expect(component.openStatus.label).toBe('Opening hours');
    expect(component.isToday(component.hours[0])).toBeFalse();
    expect(component.resolveImageUrl('/static/x.jpg')).toBe('/static/x.jpg');
  });

  it('shows no invented reviews or scores when there are none', () => {
    const { el } = setup('home');
    expect(el.querySelectorAll('.review-card').length).toBe(0);
    expect(el.querySelector('.review-scoreboard')).toBeNull();
    expect(el.querySelector('#reviews')!.textContent).toContain('No reviews yet');
  });

  it('shows a social icon only for a real profile URL', () => {
    const config = { restaurant_name: 'Test', instagram_url: 'https://www.instagram.com/example', facebook_url: 'https://facebook.com' };
    const { el } = setup('home', { api: { getPageHome: () => of({ ...data(), config }) } });
    expect(el.querySelector('.social-links a[aria-label="Instagram"]')).not.toBeNull();
    expect(el.querySelector('.social-links a[aria-label="Facebook"]')).toBeNull();
  });

  describe('booking form', () => {
    // 2030-01-07 is a Monday, 2030-01-08 a Tuesday.
    const hours = [
      { id: 1, day_of_week: 0, open_time: null, close_time: null, is_closed: true },
      { id: 2, day_of_week: 1, open_time: '12:00', close_time: '20:00', is_closed: false },
    ];
    const guest = { name: 'Ana', email: 'ana@example.com', time: '19:00', party_size: 2 };
    const book = (createReservation: jasmine.Spy) =>
      setup('book', { api: { getPageHome: () => of({ ...data(), hours }), createReservation } });

    it('offers only times inside that day\'s opening hours', () => {
      const { component } = book(jasmine.createSpy());
      component.form.patchValue({ date: '2030-01-08' });
      expect(component.availableTimeSlots[0]).toBe('12:00');
      expect(component.availableTimeSlots.at(-1)).toBe('19:30');
    });

    it('does not send a request for a closed day', () => {
      const create = jasmine.createSpy();
      const { component } = book(create);
      component.form.patchValue({ ...guest, date: '2030-01-07' });
      component.onSubmit();
      expect(create).not.toHaveBeenCalled();
      expect(component.submitError).toContain('closed on Mondays');
    });

    it('says the request is not confirmed yet and shows the real reference', () => {
      const { fixture, component, el } = book(jasmine.createSpy().and.returnValue(of({ id: 42 })));
      component.form.patchValue({ ...guest, date: '2030-01-08' });
      component.onSubmit();
      fixture.detectChanges();
      const text = el.querySelector('.success-panel')!.textContent!;
      expect(text).toContain("isn't confirmed yet");
      expect(text).toContain('FAN-42');
    });

    it('shows the reason the API gives for refusing a booking', () => {
      const error = { status: 422, error: { detail: "On Tuesdays we're open 12:00 to 20:00." } };
      const { component } = book(jasmine.createSpy().and.returnValue(throwError(() => error)));
      component.form.patchValue({ ...guest, date: '2030-01-08' });
      component.onSubmit();
      expect(component.submitError).toBe(error.error.detail);
    });
  });
});
