
import { Injectable, inject, DOCUMENT } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { BusinessHour, Config, MenuCategory } from '../services/api.service';
import { PAGE_META, PublicPage, SITE_URL } from './pages';
import { menuSchema, restaurantSchema } from './schema';

const JSON_LD_ID = 'page-jsonld';

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly titleService = inject(Title);

  setPage(page: PublicPage) {
    const { path, title, description } = PAGE_META[page];
    const url = SITE_URL + path;
    this.titleService.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.setCanonical(url);
  }

  /** Structured data comes from the same API response the page renders, so the two cannot disagree. */
  setStructuredData(page: PublicPage, config: Config, hours: BusinessHour[], categories: MenuCategory[]) {
    const blocks: object[] = [restaurantSchema(config, hours)];
    if (page === 'menu' && categories.length) blocks.push(menuSchema(categories));

    let script = this.document.getElementById(JSON_LD_ID);
    if (!script) {
      script = this.document.createElement('script');
      script.id = JSON_LD_ID;
      script.setAttribute('type', 'application/ld+json');
      this.document.head.appendChild(script);
    }
    // Admin-entered text must not be able to close the script element.
    script.textContent = JSON.stringify(blocks).replace(/</g, '\\u003c');
  }

  private setCanonical(url: string) {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }
}
