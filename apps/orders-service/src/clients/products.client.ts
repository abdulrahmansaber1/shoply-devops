import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ProductsClient {
  private readonly logger = new Logger(ProductsClient.name);
  private readonly baseUrl =
    process.env.PRODUCTS_SERVICE_URL ?? 'http://localhost:3002';

  constructor(private readonly http: HttpService) {}

  async getProduct(id: string) {
    const { data } = await firstValueFrom(
      this.http.get(`${this.baseUrl}/products/${id}`),
    );
    return data as {
      id: string;
      name: string;
      price: string;
      stock: number;
      isActive: boolean;
    };
  }

  async reserveStock(
    orderId: string,
    items: { productId: string; quantity: number }[],
  ) {
    const { data } = await firstValueFrom(
      this.http.post(`${this.baseUrl}/products/internal/reserve`, {
        orderId,
        items,
      }),
    );
    return data;
  }

  async releaseStock(
    orderId: string,
    items: { productId: string; quantity: number }[],
  ) {
    const { data } = await firstValueFrom(
      this.http.post(`${this.baseUrl}/products/internal/release`, {
        orderId,
        items,
      }),
    );
    return data;
  }
}
