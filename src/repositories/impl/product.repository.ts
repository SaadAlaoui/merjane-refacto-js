import {eq} from 'drizzle-orm';
import {type IProductRepository} from '../product.repository.port.js';
import {products} from '@/db/schema.js';
import {type Database} from '@/db/type.js';

export class ProductRepository implements IProductRepository {
	private readonly db: Database;

	public constructor({db}: {db: Database}) {
		this.db = db;
	}

	public async updateAvailable(productId: number, available: number): Promise<void> {
		await this.db.update(products).set({available}).where(eq(products.id, productId));
	}
}
