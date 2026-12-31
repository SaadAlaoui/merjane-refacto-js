import {expirableProductPolicy} from './policies/expirable-product.policy.js';
import {normalProductPolicy} from './policies/normal-product.policy.js';
import {seasonalProductPolicy} from './policies/seasonal-product.policy.js';
import {type ProductDecision, type ProductPolicy} from './product-policy.js';
import {type Product} from './product.js';

/** To support a new type of product, write its policy and register it here. */
const policies = new Map<string, ProductPolicy>([
	['NORMAL', normalProductPolicy],
	['SEASONAL', seasonalProductPolicy],
	['EXPIRABLE', expirableProductPolicy],
]);

export function decideOrderedProduct(product: Product, now: Date): ProductDecision {
	const policy = policies.get(product.type);

	// A product of an unknown type is left untouched.
	return policy ? policy(product, now) : {available: product.available};
}
