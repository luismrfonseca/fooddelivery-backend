import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { MenuService } from './menu.service';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  CreateMenuItemDto,
  UpdateMenuItemDto,
} from './dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Menu')
@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  // Category endpoints
  @Post('restaurants/:restaurantId/categories')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a menu category' })
  @ApiResponse({ status: 201, description: 'Category created' })
  async createCategory(
    @Param('restaurantId') restaurantId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
    @Body() createCategoryDto: CreateCategoryDto,
  ) {
    return this.menuService.createCategory(
      restaurantId,
      userId,
      userRole,
      createCategoryDto,
    );
  }

  @Get('restaurants/:restaurantId/categories')
  @Public()
  @ApiOperation({ summary: 'Get all categories for a restaurant' })
  @ApiResponse({ status: 200, description: 'List of categories' })
  async getCategories(@Param('restaurantId') restaurantId: string) {
    return this.menuService.getCategories(restaurantId);
  }

  @Put('categories/:categoryId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a category' })
  @ApiResponse({ status: 200, description: 'Category updated' })
  async updateCategory(
    @Param('categoryId') categoryId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.menuService.updateCategory(
      categoryId,
      userId,
      userRole,
      updateCategoryDto,
    );
  }

  @Delete('categories/:categoryId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a category' })
  @ApiResponse({ status: 200, description: 'Category deleted' })
  async deleteCategory(
    @Param('categoryId') categoryId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.menuService.deleteCategory(categoryId, userId, userRole);
  }

  // Menu Item endpoints
  @Post('categories/:categoryId/items')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a menu item' })
  @ApiResponse({ status: 201, description: 'Menu item created' })
  async createMenuItem(
    @Param('categoryId') categoryId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
    @Body() createMenuItemDto: CreateMenuItemDto,
  ) {
    return this.menuService.createMenuItem(
      categoryId,
      userId,
      userRole,
      createMenuItemDto,
    );
  }

  @Get('categories/:categoryId/items')
  @Public()
  @ApiOperation({ summary: 'Get all items in a category' })
  @ApiResponse({ status: 200, description: 'List of menu items' })
  async getMenuItems(@Param('categoryId') categoryId: string) {
    return this.menuService.getMenuItems(categoryId);
  }

  @Get('items/:itemId')
  @Public()
  @ApiOperation({ summary: 'Get a menu item by ID' })
  @ApiResponse({ status: 200, description: 'Menu item details' })
  async getMenuItem(@Param('itemId') itemId: string) {
    return this.menuService.getMenuItem(itemId);
  }

  @Put('items/:itemId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a menu item' })
  @ApiResponse({ status: 200, description: 'Menu item updated' })
  async updateMenuItem(
    @Param('itemId') itemId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
    @Body() updateMenuItemDto: UpdateMenuItemDto,
  ) {
    return this.menuService.updateMenuItem(
      itemId,
      userId,
      userRole,
      updateMenuItemDto,
    );
  }

  @Delete('items/:itemId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a menu item' })
  @ApiResponse({ status: 200, description: 'Menu item deleted' })
  async deleteMenuItem(
    @Param('itemId') itemId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.menuService.deleteMenuItem(itemId, userId, userRole);
  }
}
