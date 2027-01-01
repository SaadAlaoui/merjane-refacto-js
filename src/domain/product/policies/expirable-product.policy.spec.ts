import {describe, it, expect} from 'vitest';
import {expirableProductPolicy} from './expirable-product.policy.js';
import {buildProduct, daysFromNow, justAfter, NOW} from '@/utils/test-utils/product.fixture.js';

describe('expirableProductPolicy', () => {
	it('sells one unit until the expiry date', () => {
		const product = buildProduct({type: 'EXPIRABLE', available: 10, expiryDate: justAfter(NOW)});

		expect(expirableProductPolicy(product, NOW)).toEqual({available: 9});
	});

	it('announces the expiration and clears the stock from the exact expiry date', () => {
		const product = buildProduct({type: 'EXPIRABLE', available: 10, expiryDate: NOW});

		expect(expirableProductPolicy(product, NOW)).toEqual({
			available: 0,
			notification: {type: 'EXPIRATION', expiryDate: NOW},
		});
	});

	it('considers the product as expired when its expiry date is missing', () => {
		const product = buildProduct({type: 'EXPIRABLE', available: 10, expiryDate: null});

		expect(expirableProductPolicy(product, NOW)).toEqual({
			available: 0,
			notification: {type: 'EXPIRATION', expiryDate: null},
		});
	});

	it('also announces the expiration when out of stock but not expired yet', () => {
		const expiryDate = daysFromNow(1);
		const product = buildProduct({type: 'EXPIRABLE', available: 0, expiryDate});

		expect(expirableProductPolicy(product, NOW)).toEqual({
			available: 0,
			notification: {type: 'EXPIRATION', expiryDate},
		});
	});
});
