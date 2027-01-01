import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {type FastifyInstance} from 'fastify';
import supertest from 'supertest';
import {type DeepMockProxy, mockDeep} from 'vitest-mock-extended';
import {asValue} from 'awilix';
import {type INotificationService} from '@/services/notifications.port.js';
import {type ProductInsert, products, orders, ordersToProducts} from '@/db/schema.js';
import {type Database} from '@/db/type.js';
import {buildFastify} from '@/fastify.js';
import {daysFromNow, NOW} from '@/utils/test-utils/product.fixture.js';

type ExpectedNotifications = {
	delay?: Array<[leadTime: number, productName: string]>;
	outOfStock?: Array<[productName: string]>;
	expiration?: Array<[productName: string, expiryDate: Date]>;
};

type Scenario = {
	title: string;
	product: ProductInsert;
	expectedAvailable: number;
	expectedNotifications: ExpectedNotifications;
};

describe('POST /orders/:orderId/processOrder', () => {
	let fastify: FastifyInstance;
	let database: Database;
	let notificationServiceMock: DeepMockProxy<INotificationService>;

	beforeEach(async () => {
		vi.useFakeTimers({toFake: ['Date'], now: NOW});
		notificationServiceMock = mockDeep<INotificationService>();

		fastify = await buildFastify();
		fastify.diContainer.register({
			ns: asValue(notificationServiceMock as INotificationService),
		});
		await fastify.ready();
		database = fastify.database;
	});

	afterEach(async () => {
		vi.useRealTimers();
		await fastify.close();
	});

	const scenarios: Scenario[] = [
		{
			title: 'NORMAL in stock: sells one unit',
			product: {
				type: 'NORMAL',
				name: 'USB Cable',
				available: 30,
				leadTime: 15,
			},
			expectedAvailable: 29,
			expectedNotifications: {},
		},
		{
			title: 'NORMAL out of stock: announces the restocking delay',
			product: {
				type: 'NORMAL',
				name: 'USB Dongle',
				available: 0,
				leadTime: 10,
			},
			expectedAvailable: 0,
			expectedNotifications: {delay: [[10, 'USB Dongle']]},
		},
		{
			title: 'SEASONAL in season and in stock: sells one unit',
			product: {
				type: 'SEASONAL',
				name: 'Watermelon',
				available: 30,
				leadTime: 15,
				seasonStartDate: daysFromNow(-2),
				seasonEndDate: daysFromNow(58),
			},
			expectedAvailable: 29,
			expectedNotifications: {},
		},
		{
			title: 'SEASONAL out of stock, restocked before the season ends: announces the delay',
			product: {
				type: 'SEASONAL',
				name: 'Watermelon',
				available: 0,
				leadTime: 15,
				seasonStartDate: daysFromNow(-2),
				seasonEndDate: daysFromNow(58),
			},
			expectedAvailable: 0,
			expectedNotifications: {delay: [[15, 'Watermelon']]},
		},
		{
			title: 'SEASONAL out of stock, restocked after the season ends: announces it is unavailable',
			product: {
				type: 'SEASONAL',
				name: 'Watermelon',
				available: 0,
				leadTime: 60,
				seasonStartDate: daysFromNow(-2),
				seasonEndDate: daysFromNow(58),
			},
			expectedAvailable: 0,
			expectedNotifications: {outOfStock: [['Watermelon']]},
		},
		{
			title: 'SEASONAL before its season: announces it is unavailable and keeps the stock',
			product: {
				type: 'SEASONAL',
				name: 'Grapes',
				available: 30,
				leadTime: 15,
				seasonStartDate: daysFromNow(180),
				seasonEndDate: daysFromNow(240),
			},
			expectedAvailable: 30,
			expectedNotifications: {outOfStock: [['Grapes']]},
		},
		{
			title: 'SEASONAL after its season: announces it is unavailable and clears the stock',
			product: {
				type: 'SEASONAL',
				name: 'Strawberries',
				available: 30,
				leadTime: 15,
				seasonStartDate: daysFromNow(-60),
				seasonEndDate: daysFromNow(-1),
			},
			expectedAvailable: 0,
			expectedNotifications: {outOfStock: [['Strawberries']]},
		},
		{
			title: 'EXPIRABLE in stock and not expired: sells one unit',
			product: {
				type: 'EXPIRABLE',
				name: 'Butter',
				available: 30,
				leadTime: 15,
				expiryDate: daysFromNow(26),
			},
			expectedAvailable: 29,
			expectedNotifications: {},
		},
		{
			title: 'EXPIRABLE expired: announces the expiration and clears the stock',
			product: {
				type: 'EXPIRABLE',
				name: 'Milk',
				available: 6,
				leadTime: 90,
				expiryDate: daysFromNow(-2),
			},
			expectedAvailable: 0,
			expectedNotifications: {expiration: [['Milk', daysFromNow(-2)]]},
		},
		{
			title: 'unknown type: leaves the product untouched',
			product: {
				type: 'UNKNOWN',
				name: 'Mystery',
				available: 6,
				leadTime: 5,
			},
			expectedAvailable: 6,
			expectedNotifications: {},
		},
	];

	it.each(scenarios)('$title', async ({product, expectedAvailable, expectedNotifications}) => {
		const orderId = createOrder([product]);

		await processOrder(orderId).expect(200, {orderId});

		expect(findAllProducts()).toEqual([expect.objectContaining({...product, available: expectedAvailable})]);
		expectNotifications(expectedNotifications);
	});

	it('processes every product of the order', async () => {
		const orderId = createOrder([
			{
				type: 'NORMAL',
				name: 'USB Cable',
				available: 30,
				leadTime: 15,
			},
			{
				type: 'SEASONAL',
				name: 'Grapes',
				available: 30,
				leadTime: 15,
				seasonStartDate: daysFromNow(180),
				seasonEndDate: daysFromNow(240),
			},
			{
				type: 'EXPIRABLE',
				name: 'Milk',
				available: 6,
				leadTime: 90,
				expiryDate: daysFromNow(-2),
			},
		]);

		await processOrder(orderId)
			.expect(200, {orderId})
			.expect('Content-Type', /application\/json/);

		expect(findAllProducts().map(({name, available}) => ({name, available}))).toEqual([
			{name: 'USB Cable', available: 29},
			{name: 'Grapes', available: 30},
			{name: 'Milk', available: 0},
		]);
		expectNotifications({outOfStock: [['Grapes']], expiration: [['Milk', daysFromNow(-2)]]});
	});

	it('only processes the products of the requested order', async () => {
		const orderId = createOrder([
			{
				type: 'NORMAL',
				name: 'USB Cable',
				available: 30,
				leadTime: 15,
			},
		]);
		createOrder([
			{
				type: 'NORMAL',
				name: 'USB Dongle',
				available: 10,
				leadTime: 15,
			},
		]);

		await processOrder(orderId).expect(200, {orderId});

		expect(findAllProducts().map(product => product.available)).toEqual([29, 10]);
	});

	it('accepts an order without products', async () => {
		const orderId = createOrder([]);

		await processOrder(orderId).expect(200, {orderId});

		expectNotifications({});
	});

	it('answers 500 when the order does not exist', async () => {
		await processOrder(9999).expect(500);
	});

	it('answers 400 when the order id is not a number', async () => {
		await processOrder('abc').expect(400);
	});

	function processOrder(orderId: number | string) {
		return supertest(fastify.server).post(`/orders/${orderId}/processOrder`);
	}

	function createOrder(productsToInsert: ProductInsert[]): number {
		return database.transaction(tx => {
			const {orderId} = tx.insert(orders).values([{}]).returning({orderId: orders.id}).get();
			for (const product of productsToInsert) {
				const {productId} = tx.insert(products).values(product).returning({productId: products.id}).get();
				tx.insert(ordersToProducts).values({orderId, productId}).run();
			}

			return orderId;
		});
	}

	function findAllProducts() {
		return database.select().from(products).orderBy(products.id).all();
	}

	function expectNotifications({delay = [], outOfStock = [], expiration = []}: ExpectedNotifications) {
		expect(notificationServiceMock.sendDelayNotification.mock.calls).toEqual(delay);
		expect(notificationServiceMock.sendOutOfStockNotification.mock.calls).toEqual(outOfStock);
		expect(notificationServiceMock.sendExpirationNotification.mock.calls).toEqual(expiration);
	}
});
