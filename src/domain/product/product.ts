/* eslint-disable @typescript-eslint/ban-types -- a date that does not apply to the product is stored as null */
export type Product = {
	id: number;
	name: string;
	type: string;
	available: number;
	/** Number of days needed to restock the product. */
	leadTime: number;
	expiryDate: Date | null;
	seasonStartDate: Date | null;
	seasonEndDate: Date | null;
};
