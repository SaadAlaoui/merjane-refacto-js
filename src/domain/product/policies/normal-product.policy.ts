import {type ProductPolicy} from '../product-policy.js';

export const normalProductPolicy: ProductPolicy = ({available, leadTime}) => {
	if (available > 0) {
		return {available: available - 1};
	}

	if (leadTime > 0) {
		return {available, notification: {type: 'DELAY', leadTime}};
	}

	return {available};
};
