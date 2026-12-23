import { InventoryService } from '../inventory/inventory.service.js';
import { CatalogRepository } from './catalog.repository.js';

export class CatalogService {
  private readonly repository = new CatalogRepository();
  private readonly inventory = new InventoryService();

  sources(): string[] {
    return [this.repository.tableName(), this.inventory.source()];
  }
}
