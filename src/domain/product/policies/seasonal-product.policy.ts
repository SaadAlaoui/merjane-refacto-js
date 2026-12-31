import {type ProductPolicy} from '../product-policy.js';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export const seasonalProductPolicy: ProductPolicy = (product, now) => {
	const {available, leadTime} = product;
	// A seasonal product always has a season. If a date is missing, it compares as a date in the past.
	const seasonStartDate = product.seasonStartDate!;
	const seasonEndDate = product.seasonEndDate!;

	const isInSeason = now > seasonStartDate && now < seasonEndDate;
	if (isInSeason && available > 0) {
		return {available: available - 1};
	}

	const isRestockedAfterSeason = restockingDate(now, leadTime) > seasonEndDate;
	if (isRestockedAfterSeason) {
		return {available: 0, notification: {type: 'OUT_OF_STOCK'}};
	}

	const isBeforeSeason = now < seasonStartDate;
	if (isBeforeSeason) {
		return {available, notification: {type: 'OUT_OF_STOCK'}};
	}

	return {available, notification: {type: 'DELAY', leadTime}};
};

function restockingDate(now: Date, leadTime: number): Date {
	return new Date(now.getTime() + (leadTime * MILLISECONDS_PER_DAY));
}
