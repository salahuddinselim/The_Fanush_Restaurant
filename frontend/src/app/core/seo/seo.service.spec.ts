import { TestBed } from '@angular/core/testing';
import { BusinessHour, Config, MenuCategory } from '../services/api.service';
import { PAGE_META, SITE_URL } from './pages';
import { addressSchema, menuSchema, openingHoursSchema, restaurantSchema } from './schema';
import { SeoService } from './seo.service';

const hour = (day: number, open: string | null, close: string | null, closed = false): BusinessHour =>
  ({ id: day, day_of_week: day, open_time: open, close_time: close, is_closed: closed });

const category = (id: number, name: string, dishes: string[]): MenuCategory => ({
  id, name, display_order: id, is_active: true,
  items: dishes.map((dish, i) => ({
    id: id * 100 + i, category_id: id, name: dish, description: null, price: 18.5,
    image_url: null, is_available: true, display_order: i,
  })),
});

describe('structured data', () => {
  it('groups days with the same hours and leaves out closed days', () => {
    const result = openingHoursSchema([
      hour(2, '10:30', '21:00'), hour(0, null, null, true), hour(1, '10:30', '21:00'), hour(4, '10:30', '22:00'),
    ]);
    expect(result).toEqual([
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Tuesday', 'Wednesday'], opens: '10:30', closes: '21:00' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Friday'], opens: '10:30', closes: '22:00' },
    ]);
  });

  it('splits an Australian address and keeps any other format whole', () => {
    expect(addressSchema('2310 Albany Hwy, Gosnells WA 6110')).toEqual(jasmine.objectContaining({
      streetAddress: '2310 Albany Hwy', addressLocality: 'Gosnells', addressRegion: 'WA', postalCode: '6110',
    }));
    expect(addressSchema('Somewhere else')['streetAddress']).toBe('Somewhere else');
  });

  it('omits opening hours when the API returned none', () => {
    expect('openingHoursSpecification' in restaurantSchema({}, [])).toBeFalse();
  });

  it('skips a menu category that only repeats dishes from other categories', () => {
    const menu = menuSchema([
      category(1, 'Most Ordered', ['Carbonara', 'Chips']), category(2, 'Pasta', ['Carbonara', 'Ragu']), category(3, 'Sides', ['Chips', 'Arancini']),
    ]);
    expect(menu.hasMenuSection.map(s => s.name)).toEqual(['Pasta', 'Sides']);
    expect(menu.hasMenuSection[0].hasMenuItem[0].offers.price).toBe('18.50');
  });
});

describe('SeoService', () => {
  let service: SeoService;
  const jsonLd = () => document.getElementById('page-jsonld') as HTMLScriptElement;

  beforeEach(() => { service = TestBed.inject(SeoService); });
  afterEach(() => {
    jsonLd()?.remove();
    document.head.querySelector('link[rel="canonical"]')?.remove();
  });

  it('sets a distinct title and canonical for each page without duplicating tags', () => {
    service.setPage('home');
    service.setPage('menu');
    expect(document.title).toBe(PAGE_META.menu.title);
    const canonicals = document.head.querySelectorAll('link[rel="canonical"]');
    expect(canonicals.length).toBe(1);
    expect(canonicals[0].getAttribute('href')).toBe(`${SITE_URL}/menu`);
  });

  it('adds the Menu block only on the menu page', () => {
    const menu = [category(1, 'Pasta', ['Ragu'])];
    service.setStructuredData('home', {}, [], menu);
    expect(JSON.parse(jsonLd().textContent!).length).toBe(1);
    service.setStructuredData('menu', {}, [], menu);
    expect(JSON.parse(jsonLd().textContent!).length).toBe(2);
    expect(document.querySelectorAll('#page-jsonld').length).toBe(1);
  });

  it('escapes admin text that tries to close the script element', () => {
    const config: Config = { restaurant_name: '</script><img src=x>' };
    service.setStructuredData('home', config, [], []);
    expect(jsonLd().textContent).not.toContain('</script>');
    expect(JSON.parse(jsonLd().textContent!)[0].name).toBe('</script><img src=x>');
  });
});
