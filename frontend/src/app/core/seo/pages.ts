export type PublicPage = 'home' | 'menu' | 'book' | 'visit';

export interface PageMeta {
  path: string;
  title: string;
  description: string;
}

export const SITE_URL = 'https://www.fanusrestaurant.com.au';

export const PAGE_META: Record<PublicPage, PageMeta> = {
  home: {
    path: '/',
    title: 'Italian Restaurant in Gosnells WA | The Fanus Restaurant',
    description:
      'Pasta, risotto, burgers and grill classics on Albany Hwy, Gosnells WA. Family-friendly with free on-site parking. Book a table online or call to order.',
  },
  menu: {
    path: '/menu',
    title: 'Menu — Pasta, Risotto, Burgers & Parma | The Fanus, Gosnells',
    description:
      'See our full menu with prices: fresh pasta, prawn risotto, chicken parma, steak burgers and thick shakes. Dine in or call to order in Gosnells, WA.',
  },
  book: {
    path: '/book',
    title: 'Book a Table in Gosnells | The Fanus Restaurant',
    description:
      'Book a table at The Fanus Restaurant, 2310 Albany Hwy, Gosnells. Choose your date, time and group size online. No card required, and walk-ins are welcome.',
  },
  visit: {
    path: '/visit',
    title: 'Opening Hours, Parking & Directions | The Fanus, Gosnells WA',
    description:
      'Find The Fanus Restaurant at 2310 Albany Hwy, Gosnells WA 6110. Opening hours, map, free on-site parking at the rear and wheelchair access.',
  },
};
