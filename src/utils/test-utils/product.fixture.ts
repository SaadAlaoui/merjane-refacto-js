import {type Product} from '@/domain/product/product.js';

export const NOW = new Date('2024-06-15T12:00:00.000Z');

export const ONE_MILLISECOND = 1;
export const ONE_DAY = 24 * 60 * 60 * 1000;

export function fromNow(milliseconds: number): Date {
	return new Date(NOW.getTime() + milliseconds);
}

export function buildProduct(overrides: Partial<Product> = {}): Product {
	return {
		id: 1,
		name: 'USB Cable',
		type: 'NORMAL',
		available: 10,
		leadTime: 15,
		expiryDate: null,
		seasonStartDate: null,
		seasonEndDate: null,
		...overrides,
	};
}
