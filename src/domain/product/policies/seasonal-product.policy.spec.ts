import {describe, it, expect} from 'vitest';
import {seasonalProductPolicy} from './seasonal-product.policy.js';
import {type Product} from '@/domain/product/product.js';
import {
	buildProduct, fromNow, NOW, ONE_DAY, ONE_MILLISECOND,
} from '@/utils/test-utils/product.fixture.js';

describe('seasonalProductPolicy', () => {
	function buildSeasonalProduct(overrides: Partial<Product> = {}): Product {
		return buildProduct({
			type: 'SEASONAL',
			leadTime: 5,
			seasonStartDate: fromNow(-10 * ONE_DAY),
			seasonEndDate: fromNow(10 * ONE_DAY),
			...overrides,
		});
	}

	describe('in season', () => {
		it('sells one unit, even if restocking would end after the season', () => {
			const product = buildSeasonalProduct({available: 10, leadTime: 90});

			expect(seasonalProductPolicy(product, NOW)).toEqual({available: 9});
		});

		it('announces the delay when restocked exactly at the end of the season', () => {
			const product = buildSeasonalProduct({available: 0, leadTime: 5, seasonEndDate: fromNow(5 * ONE_DAY)});

			expect(seasonalProductPolicy(product, NOW)).toEqual({available: 0, notification: {type: 'DELAY', leadTime: 5}});
		});

		it('announces it is unavailable when restocked just after the end of the season', () => {
			const product = buildSeasonalProduct({available: 0, leadTime: 5, seasonEndDate: fromNow((5 * ONE_DAY) - ONE_MILLISECOND)});

			expect(seasonalProductPolicy(product, NOW)).toEqual({available: 0, notification: {type: 'OUT_OF_STOCK'}});
		});
	});

	describe('before the season', () => {
		it('announces it is unavailable and keeps the stock when restocked before the end of the season', () => {
			const product = buildSeasonalProduct({available: 10, seasonStartDate: fromNow(ONE_MILLISECOND)});

			expect(seasonalProductPolicy(product, NOW)).toEqual({available: 10, notification: {type: 'OUT_OF_STOCK'}});
		});

		it('announces it is unavailable and clears the stock when restocked after the end of the season', () => {
			const product = buildSeasonalProduct({
				available: 10, leadTime: 90, seasonStartDate: fromNow(ONE_DAY), seasonEndDate: fromNow(60 * ONE_DAY),
			});

			expect(seasonalProductPolicy(product, NOW)).toEqual({available: 0, notification: {type: 'OUT_OF_STOCK'}});
		});
	});

	it('does not sell yet at the exact start of the season', () => {
		const product = buildSeasonalProduct({available: 10, leadTime: 5, seasonStartDate: NOW});

		expect(seasonalProductPolicy(product, NOW)).toEqual({available: 10, notification: {type: 'DELAY', leadTime: 5}});
	});

	it('does not sell anymore at the exact end of the season', () => {
		const product = buildSeasonalProduct({available: 10, seasonEndDate: NOW});

		expect(seasonalProductPolicy(product, NOW)).toEqual({available: 0, notification: {type: 'OUT_OF_STOCK'}});
	});

	it('considers the season as over when its end date is missing', () => {
		const product = buildSeasonalProduct({available: 10, seasonEndDate: null});

		expect(seasonalProductPolicy(product, NOW)).toEqual({available: 0, notification: {type: 'OUT_OF_STOCK'}});
	});

	it('announces it is unavailable and clears the stock after the season', () => {
		const product = buildSeasonalProduct({available: 10, seasonEndDate: fromNow(-ONE_DAY)});

		expect(seasonalProductPolicy(product, NOW)).toEqual({available: 0, notification: {type: 'OUT_OF_STOCK'}});
	});
});
