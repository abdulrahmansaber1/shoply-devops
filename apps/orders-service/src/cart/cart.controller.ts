import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
  Req,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { JwtAuthGuard } from '@app/shared';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  get(@Req() req: any) {
    return this.cart.getOrCreate(req.user.userId);
  }

  @Post('items')
  add(@Req() req: any, @Body() dto: AddToCartDto) {
    return this.cart.addItem(req.user.userId, dto);
  }

  @Patch('items/:id')
  update(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cart.updateItem(req.user.userId, id, dto);
  }

  @Delete('items/:id')
  remove(@Req() req: any, @Param('id') id: string) {
    return this.cart.removeItem(req.user.userId, id);
  }
}
