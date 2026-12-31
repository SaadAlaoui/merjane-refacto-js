import {type Product} from '@/domain/product/product.js';
import {addDays} from '@/shared/date.js';

export const NOW = new Date('2024-06-15T12:00:00.000Z');

export function daysFromNow(days: number): Date {
	return addDays(NOW, days);
}

export function justBefore(date: Date): Date {
	return new Date(date.getTime() - 1);
}

export function justAfter(date: Date): Date {
	return new Date(date.getTime() + 1);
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
