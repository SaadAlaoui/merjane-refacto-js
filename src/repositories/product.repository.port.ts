export type IProductRepository = {
	updateAvailable(productId: number, available: number): Promise<void>;
};
