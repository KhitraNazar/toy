import { InventoryRepository } from './inventory.repository.js';

export class InventoryService {
  private readonly repository = new InventoryRepository();

  source(): string {
    return this.repository.tableName();
  }
}
