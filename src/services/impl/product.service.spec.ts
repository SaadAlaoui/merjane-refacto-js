import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {mock, type MockProxy} from 'vitest-mock-extended';
import {type INotificationService} from '../notifications.port.js';
import {ProductService} from './product.service.js';
import {type IProductRepository} from '@/repositories/product.repository.port.js';
import {buildProduct, daysFromNow, NOW} from '@/utils/test-utils/product.fixture.js';

describe('ProductService', () => {
	let notificationServiceMock: MockProxy<INotificationService>;
	let productRepositoryMock: MockProxy<IProductRepository>;
	let productService: ProductService;

	beforeEach(() => {
		vi.useFakeTimers({toFake: ['Date'], now: NOW});
		notificationServiceMock = mock<INotificationService>();
		productRepositoryMock = mock<IProductRepository>();
		productService = new ProductService({ns: notificationServiceMock, productRepository: productRepositoryMock});
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('saves the new stock without notifying when the product is sold', async () => {
		await productService.processOrderedProduct(buildProduct({id: 7, available: 10}));

		expect(productRepositoryMock.updateAvailable.mock.calls).toEqual([[7, 9]]);
		expectNotificationCounts({delay: 0, outOfStock: 0, expiration: 0});
	});

	it('sends a delay notification without saving an unchanged stock', async () => {
		await productService.processOrderedProduct(buildProduct({name: 'RJ45 Cable', available: 0, leadTime: 15}));

		expect(notificationServiceMock.sendDelayNotification).toHaveBeenCalledWith(15, 'RJ45 Cable');
		expectNotificationCounts({delay: 1, outOfStock: 0, expiration: 0});
		expect(productRepositoryMock.updateAvailable).not.toHaveBeenCalled();
	});

	it('sends an out of stock notification', async () => {
		await productService.processOrderedProduct(
			buildProduct({
				type: 'SEASONAL',
				name: 'Grapes',
				seasonStartDate: daysFromNow(1),
				seasonEndDate: daysFromNow(60),
			}),
		);

		expect(notificationServiceMock.sendOutOfStockNotification).toHaveBeenCalledWith('Grapes');
		expectNotificationCounts({delay: 0, outOfStock: 1, expiration: 0});
	});

	it('clears the stock and sends an expiration notification', async () => {
		const expiryDate = daysFromNow(-1);

		await productService.processOrderedProduct(
			buildProduct({
				id: 7,
				type: 'EXPIRABLE',
				name: 'Milk',
				expiryDate,
			}),
		);

		expect(productRepositoryMock.updateAvailable.mock.calls).toEqual([[7, 0]]);
		expect(notificationServiceMock.sendExpirationNotification).toHaveBeenCalledWith('Milk', expiryDate);
		expectNotificationCounts({delay: 0, outOfStock: 0, expiration: 1});
	});

	it('does not notify when the stock could not be saved', async () => {
		productRepositoryMock.updateAvailable.mockRejectedValue(new Error('Database error'));
		const expiredProduct = buildProduct({type: 'EXPIRABLE', expiryDate: daysFromNow(-1)});

		await expect(productService.processOrderedProduct(expiredProduct)).rejects.toThrow('Database error');

		expectNotificationCounts({delay: 0, outOfStock: 0, expiration: 0});
	});

	it('leaves a product of an unknown type untouched', async () => {
		await productService.processOrderedProduct(buildProduct({type: 'UNKNOWN'}));

		expect(productRepositoryMock.updateAvailable).not.toHaveBeenCalled();
		expectNotificationCounts({delay: 0, outOfStock: 0, expiration: 0});
	});

	function expectNotificationCounts({
		delay,
		outOfStock,
		expiration,
	}: {
		delay: number;
		outOfStock: number;
		expiration: number;
	}) {
		expect(notificationServiceMock.sendDelayNotification).toHaveBeenCalledTimes(delay);
		expect(notificationServiceMock.sendOutOfStockNotification).toHaveBeenCalledTimes(outOfStock);
		expect(notificationServiceMock.sendExpirationNotification).toHaveBeenCalledTimes(expiration);
	}
});
