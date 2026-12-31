import {type ProductService} from './product.service.js';
import {OrderNotFoundError} from '@/domain/order/order-not-found.error.js';
import {type IOrderRepository} from '@/repositories/order.repository.port.js';

type Dependencies = {
	orderRepository: IOrderRepository;
	productService: Pick<ProductService, 'processOrderedProduct'>;
};

export class OrderService {
	private readonly orderRepository: IOrderRepository;
	private readonly productService: Dependencies['productService'];

	public constructor({orderRepository, productService}: Dependencies) {
		this.orderRepository = orderRepository;
		this.productService = productService;
	}

	public async processOrder(orderId: number): Promise<void> {
		const order = await this.orderRepository.findWithProducts(orderId);
		if (!order) {
			throw new OrderNotFoundError(orderId);
		}

		for (const product of order.products) {
			// Products are processed one by one so that customers are notified in the order of the products.
			await this.productService.processOrderedProduct(product); // eslint-disable-line no-await-in-loop
		}
	}
}
