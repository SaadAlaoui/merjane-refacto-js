import {type Product} from '@/domain/product/product.js';

export type OrderWithProducts = {
	id: number;
	products: Product[];
};

export type IOrderRepository = {
	findWithProducts(orderId: number): Promise<OrderWithProducts | undefined>;
};
