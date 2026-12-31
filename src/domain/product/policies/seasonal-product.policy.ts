import {type ProductPolicy} from '../product-policy.js';
import {addDays} from '@/shared/date.js';

export const seasonalProductPolicy: ProductPolicy = (product, now) => {
	const {available, leadTime} = product;
	// A seasonal product always has a season. If a date is missing, it compares as a date in the past.
	const seasonStartDate = product.seasonStartDate!;
	const seasonEndDate = product.seasonEndDate!;

	const isInSeason = now > seasonStartDate && now < seasonEndDate;
	if (isInSeason && available > 0) {
		return {available: available - 1};
	}

	const isRestockedAfterSeason = addDays(now, leadTime) > seasonEndDate;
	if (isRestockedAfterSeason) {
		return {available: 0, notification: {type: 'OUT_OF_STOCK'}};
	}

	const isBeforeSeason = now < seasonStartDate;
	if (isBeforeSeason) {
		return {available, notification: {type: 'OUT_OF_STOCK'}};
	}

	return {available, notification: {type: 'DELAY', leadTime}};
};
