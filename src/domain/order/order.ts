import {type Product} from '../product/product.js';

export type Order = {
	id: number;
	products: Product[];
};
