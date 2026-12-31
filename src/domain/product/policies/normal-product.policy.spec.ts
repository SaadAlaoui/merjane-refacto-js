import {describe, it, expect} from 'vitest';
import {normalProductPolicy} from './normal-product.policy.js';
import {buildProduct, NOW} from '@/utils/test-utils/product.fixture.js';

describe('normalProductPolicy', () => {
	it('sells the last unit', () => {
		const product = buildProduct({available: 1});

		expect(normalProductPolicy(product, NOW)).toEqual({available: 0});
	});

	it('announces the restocking delay when out of stock', () => {
		const product = buildProduct({available: 0, leadTime: 15});

		expect(normalProductPolicy(product, NOW)).toEqual({available: 0, notification: {type: 'DELAY', leadTime: 15}});
	});

	it('announces nothing when out of stock without restocking delay', () => {
		const product = buildProduct({available: 0, leadTime: 0});

		expect(normalProductPolicy(product, NOW)).toEqual({available: 0});
	});
});
