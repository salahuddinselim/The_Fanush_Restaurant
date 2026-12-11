import { BusinessHour, Config, MenuCategory } from '../services/api.service';
import { PAGE_META, SITE_URL } from './pages';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Groups days that share the same hours. Closed days are omitted, which schema.org reads as closed. */
export function openingHoursSchema(hours: BusinessHour[]) {
  const groups = new Map<string, { opens: string; closes: string; days: string[] }>();
  for (const h of [...hours].sort((a, b) => a.day_of_week - b.day_of_week)) {
    if (h.is_closed || !h.open_time || !h.close_time) continue;
    const key = `${h.open_time}-${h.close_time}`;
    const group = groups.get(key) ?? { opens: h.open_time, closes: h.close_time, days: [] };
    group.days.push(DAYS[h.day_of_week]);
    groups.set(key, group);
  }
  return [...groups.values()].map(g => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: g.days,
    opens: g.opens,
    closes: g.closes,
  }));
}

/** Splits "2310 Albany Hwy, Gosnells WA 6110"; an address in another shape is kept whole. */
export function addressSchema(address: string) {
  const match = /^(.+),\s*(.+?)\s+([A-Z]{2,3})\s+(\d{4})$/.exec(address.trim());
  return match
    ? {
        '@type': 'PostalAddress',
        streetAddress: match[1],
        addressLocality: match[2],
        addressRegion: match[3],
        postalCode: match[4],
        addressCountry: 'AU',
      }
    : { '@type': 'PostalAddress', streetAddress: address, addressCountry: 'AU' };
}

/** Social profiles set in Site Settings. A bare "https://instagram.com" is not a profile, so it is ignored. */
export function socialLinks(config: Config): { instagram: string; facebook: string } {
  const profile = (key: string, site: string) => {
    const url = (config[key] ?? '').trim();
    return new RegExp(`^https://(www\\.)?${site}\\.com/[^/?#]`, 'i').test(url) ? url : '';
  };
  return { instagram: profile('instagram_url', 'instagram'), facebook: profile('facebook_url', 'facebook') };
}

// Deliberately absent until confirmed: geo, aggregateRating.
export function restaurantSchema(config: Config, hours: BusinessHour[]) {
  const address = config['address'];
  const phone = config['phone'];
  const email = config['email'];
  const access = config['parking_info'] ?? '';
  const amenities = [
    ...(/free.*parking/i.test(access) ? ['Free on-site parking'] : []),
    ...(/wheelchair/i.test(access) ? ['Wheelchair accessible'] : []),
  ];
  const opening = openingHoursSchema(hours);
  const profiles = Object.values(socialLinks(config)).filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    '@id': `${SITE_URL}/#restaurant`,
    name: config['restaurant_name'] || 'The Fanus Restaurant',
    description: PAGE_META.home.description,
    url: `${SITE_URL}/`,
    image: `${SITE_URL}/og-image.jpg`,
    ...(phone ? { telephone: phone.replace(/\s+/g, '') } : {}),
    ...(email ? { email } : {}),
    ...(address
      ? {
          address: addressSchema(address),
          hasMap: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`,
        }
      : {}),
    servesCuisine: ['Italian', 'Pasta', 'Burgers', 'Grill'],
    ...(profiles.length ? { sameAs: profiles } : {}),
    priceRange: '$$',
    currenciesAccepted: 'AUD',
    ...(opening.length ? { openingHoursSpecification: opening } : {}),
    hasMenu: `${SITE_URL}/menu`,
    acceptsReservations: `${SITE_URL}/book`,
    ...(amenities.length
      ? { amenityFeature: amenities.map(name => ({ '@type': 'LocationFeatureSpecification', name, value: true })) }
      : {}),
    potentialAction: {
      '@type': 'ReserveAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/book`,
        inLanguage: 'en-AU',
        actionPlatform: ['https://schema.org/DesktopWebPlatform', 'https://schema.org/MobileWebPlatform'],
      },
      result: { '@type': 'FoodEstablishmentReservation', name: 'Table reservation at The Fanus Restaurant' },
    },
  };
}

export function menuSchema(categories: MenuCategory[]) {
  // A category whose dishes all appear elsewhere ("Most Ordered") would list them twice.
  const sections = categories.filter(cat => {
    const others = new Set(categories.filter(c => c !== cat).flatMap(c => c.items.map(i => i.name)));
    return cat.items.length > 0 && !cat.items.every(i => others.has(i.name));
  });
  return {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    '@id': `${SITE_URL}/menu#menu`,
    name: 'The Fanus Restaurant Menu',
    url: `${SITE_URL}/menu`,
    inLanguage: 'en-AU',
    hasMenuSection: sections.map(cat => ({
      '@type': 'MenuSection',
      name: cat.name,
      hasMenuItem: cat.items.map(item => ({
        '@type': 'MenuItem',
        name: item.name,
        ...(item.description ? { description: item.description } : {}),
        offers: { '@type': 'Offer', price: item.price.toFixed(2), priceCurrency: 'AUD' },
      })),
    })),
  };
}
