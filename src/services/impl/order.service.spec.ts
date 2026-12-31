import {
	describe, it, expect, beforeEach,
} from 'vitest';
import {mock, type MockProxy} from 'vitest-mock-extended';
import {OrderService} from './order.service.js';
import {type ProductService} from './product.service.js';
import {OrderNotFoundError} from '@/domain/order/order-not-found.error.js';
import {type IOrderRepository} from '@/repositories/order.repository.port.js';
import {buildProduct} from '@/utils/test-utils/product.fixture.js';

describe('OrderService', () => {
	let orderRepositoryMock: MockProxy<IOrderRepository>;
	let productServiceMock: MockProxy<Pick<ProductService, 'processOrderedProduct'>>;
	let orderService: OrderService;

	beforeEach(() => {
		orderRepositoryMock = mock<IOrderRepository>();
		productServiceMock = mock<Pick<ProductService, 'processOrderedProduct'>>();
		orderService = new OrderService({orderRepository: orderRepositoryMock, productService: productServiceMock});
	});

	it('processes the products of the order one after the other', async () => {
		const cable = buildProduct({id: 1, name: 'USB Cable'});
		const dongle = buildProduct({id: 2, name: 'USB Dongle'});
		orderRepositoryMock.findWithProducts.calledWith(42).mockResolvedValue({id: 42, products: [cable, dongle]});

		await orderService.processOrder(42);

		expect(productServiceMock.processOrderedProduct.mock.calls).toEqual([[cable], [dongle]]);
	});

	it('stops at the first product that fails', async () => {
		const cable = buildProduct({id: 1, name: 'USB Cable'});
		const dongle = buildProduct({id: 2, name: 'USB Dongle'});
		orderRepositoryMock.findWithProducts.mockResolvedValue({id: 42, products: [cable, dongle]});
		productServiceMock.processOrderedProduct.mockRejectedValueOnce(new Error('Database error'));

		await expect(orderService.processOrder(42)).rejects.toThrow('Database error');

		expect(productServiceMock.processOrderedProduct.mock.calls).toEqual([[cable]]);
	});

	it('rejects an order that does not exist', async () => {
		orderRepositoryMock.findWithProducts.mockResolvedValue(undefined);

		await expect(orderService.processOrder(42)).rejects.toThrow(OrderNotFoundError);
		expect(productServiceMock.processOrderedProduct).not.toHaveBeenCalled();
	});
});
