import {type Order} from '@/domain/order/order.js';

export type IOrderRepository = {
	findWithProducts(orderId: number): Promise<Order | undefined>;
};
