import { AdminShellComponent } from '@app/shared/admin-shell.component';
import { Component, OnInit } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { API_URL, ApiService, MenuCategory, MenuItem } from '../../core/services/api.service';

@Component({
  selector: 'app-menu-manager',
  standalone: true,
  imports: [AdminShellComponent, FormsModule],
  templateUrl: './menu-manager.component.html',
  styleUrl: './menu-manager.component.scss',
})
export class MenuManagerComponent implements OnInit {
  categories: MenuCategory[] = [];
  newCatName = '';
  newItem: Partial<MenuItem> & { category_id: number } = { category_id: 0, name: '', price: 0, description: '', display_order: 0 };
  editingItem: MenuItem | null = null;
  apiBase = API_URL;

  constructor(private api: ApiService) {}

  ngOnInit() { this.load(); }

  load() {
    this.api.getAllCategories().subscribe(c => {
      this.categories = c;
      if (!c.length) {
        this.newItem.category_id = 0;
      } else if (!c.some(category => category.id === this.newItem.category_id)) {
        this.newItem.category_id = c[0].id;
      }
    });
  }

  resolveImageUrl(url: string | null): string {
    if (!url) return '';
    if (/^(https?:)?\/\//i.test(url)) return url;
    return this.apiBase + (url.startsWith('/') ? '' : '/') + url;
  }

  addCategory() {
    const name = this.newCatName.trim();
    if (!name) return;
    this.api.createCategory({ name, display_order: this.categories.length + 1 }).subscribe(() => { this.newCatName = ''; this.load(); });
  }

  toggleCategory(cat: MenuCategory) {
    this.api.updateCategory(cat.id, { is_active: !cat.is_active }).subscribe(() => this.load());
  }

  deleteCategory(id: number) {
    if (!confirm('Delete category and all its items?')) return;
    this.api.deleteCategory(id).subscribe(() => this.load());
  }

  addItem() {
    const name = this.newItem.name?.trim();
    if (!name || !this.newItem.category_id) return;
    this.api.createItem({ ...this.newItem, name }).subscribe(() => { this.newItem = { category_id: this.categories[0]?.id || 0, name: '', price: 0, description: '', display_order: 0 }; this.load(); });
  }

  startEdit(item: MenuItem) { this.editingItem = { ...item }; }
  cancelEdit() { this.editingItem = null; }

  saveEdit() {
    if (!this.editingItem) return;
    const { id, ...data } = this.editingItem;
    this.api.updateItem(id, data).subscribe(() => { this.editingItem = null; this.load(); });
  }

  deleteItem(id: number) {
    if (!confirm('Delete this item?')) return;
    this.api.deleteItem(id).subscribe(() => this.load());
  }

  uploadImage(itemId: number, event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.api.uploadItemImage(itemId, file).subscribe(() => this.load());
  }

  removeImage(itemId: number) {
    if (!confirm('Remove photo from this item?')) return;
    this.api.removeItemImage(itemId).subscribe(() => this.load());
  }
}
