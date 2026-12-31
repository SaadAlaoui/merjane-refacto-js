import {eq} from 'drizzle-orm';
import {type IOrderRepository, type OrderWithProducts} from '../order.repository.port.js';
import {orders} from '@/db/schema.js';
import {type Database} from '@/db/type.js';

export class OrderRepository implements IOrderRepository {
	private readonly db: Database;

	public constructor({db}: {db: Database}) {
		this.db = db;
	}

	public async findWithProducts(orderId: number): Promise<OrderWithProducts | undefined> {
		const order = await this.db.query.orders.findFirst({
			where: eq(orders.id, orderId),
			with: {
				products: {
					columns: {},
					with: {
						product: true,
					},
				},
			},
		});

		return order && {
			id: order.id,
			products: order.products.map(({product}) => product),
		};
	}
}
