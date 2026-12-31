import {type ProductPolicy} from '../product-policy.js';

export const expirableProductPolicy: ProductPolicy = (product, now) => {
	const {available} = product;
	// An expirable product always has an expiry date. If it is missing, it compares as a date in the past.
	const expiryDate = product.expiryDate!;

	const isExpired = expiryDate <= now;
	if (!isExpired && available > 0) {
		return {available: available - 1};
	}

	// The expiration is also announced when the product is out of stock but not expired yet.
	return {available: 0, notification: {type: 'EXPIRATION', expiryDate}};
};
