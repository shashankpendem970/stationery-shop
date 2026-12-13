import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import {
  CreateProductInput,
  UpdateProductInput,
  ProductQueryInput,
  AdjustStockInput,
} from '../validators/product.validator';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatProductResponse(p: any) {
  const sellingPrice = Number(p.sellingPrice);
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    description: p.description,
    sellingPrice,
    costPrice: Number(p.costPrice),
    price: sellingPrice, // frontend convenience alias
    originalPrice: sellingPrice, // single selling price
    unit: p.unit || 'Pcs',
    stockQuantity: p.stockQuantity,
    stock: p.stockQuantity, // frontend convenience alias
    lowStockThreshold: p.lowStockThreshold,
    imageUrl: p.imageUrl,
    images: p.imageUrl ? [p.imageUrl] : [],
    isActive: p.isActive,
    categoryId: p.categoryId,
    category: p.category?.slug || p.categoryId,
    categoryName: p.category?.name || '',
    brand: p.brand || 'Maa Tarini',
    hsnCode: p.hsnCode || '4820',
    gstRate: p.gstRate ?? 12,
    rating: Number(p.rating || 5.0),
    reviewCount: p.reviewCount || 0,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

export async function getProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as ProductQueryInput;
    const { category, search, isActive, page, limit, sortBy } = query;

    const where: Prisma.ProductWhereInput = {};

    // Active status filter (if unspecified and not admin request, default to active)
    if (isActive !== undefined) {
      where.isActive = isActive;
    } else {
      where.isActive = true;
    }

    // Category filter by ID or slug; exclude automated test-supplies and inactive categories from active storefront listings
    if (category && category !== 'all') {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [
            { categoryId: category },
            { category: { slug: category } },
          ],
        },
        ...(where.isActive === true ? [{ category: { isActive: true } }] : []),
      ];
    } else if (where.isActive === true) {
      where.category = {
        isActive: true,
        slug: { not: 'test-supplies' },
      };
    }

    // Search filter across name, SKU, brand, and description
    if (search && search.trim()) {
      const term = search.trim();
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            { sku: { contains: term, mode: 'insensitive' } },
            { brand: { contains: term, mode: 'insensitive' } },
            { description: { contains: term, mode: 'insensitive' } },
          ],
        },
      ];
    }

    // Sort order (default featured puts PE-ITM-001..086 in clean catalog order)
    let orderBy: Prisma.ProductOrderByWithRelationInput = { sku: 'asc' };
    if (sortBy === 'price-low') {
      orderBy = { sellingPrice: 'asc' };
    } else if (sortBy === 'price-high') {
      orderBy = { sellingPrice: 'desc' };
    } else if (sortBy === 'rating') {
      orderBy = { rating: 'desc' };
    } else if (sortBy === 'name') {
      orderBy = { name: 'asc' };
    } else if (sortBy === 'createdAt') {
      orderBy = { createdAt: 'desc' };
    }

    const skip = (page - 1) * limit;

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
        },
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        products: products.map(formatProductResponse),
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getProductById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id }, { slug: id }, { sku: id }],
      },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
      },
    });

    if (!product) {
      throw new AppError(`Product with identifier "${id}" not found.`, 404, 'PRODUCT_NOT_FOUND');
    }

    return res.status(200).json({
      success: true,
      data: formatProductResponse(product),
    });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const input = req.body as CreateProductInput;

    // Verify category existence
    const category = await prisma.category.findFirst({
      where: {
        OR: [{ id: input.categoryId }, { slug: input.categoryId }],
      },
    });

    if (!category) {
      throw new AppError(`Category "${input.categoryId}" not found.`, 400, 'CATEGORY_NOT_FOUND');
    }

    // Auto-generate slug if not provided
    const baseSlug = input.slug || slugify(input.name);
    let uniqueSlug = baseSlug;
    let counter = 1;
    while (await prisma.product.findUnique({ where: { slug: uniqueSlug } })) {
      uniqueSlug = `${baseSlug}-${counter++}`;
    }

    // Check duplicate SKU
    const existingSku = await prisma.product.findUnique({
      where: { sku: input.sku.toUpperCase() },
    });
    if (existingSku) {
      throw new AppError(`A product with SKU "${input.sku.toUpperCase()}" already exists.`, 409, 'DUPLICATE_SKU');
    }

    // Run creation & initial stock movement in a single database transaction
    const createdProduct = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name: input.name,
          slug: uniqueSlug,
          sku: input.sku.toUpperCase(),
          description: input.description,
          sellingPrice: new Prisma.Decimal(input.sellingPrice),
          costPrice: new Prisma.Decimal(input.costPrice ?? input.sellingPrice),
          stockQuantity: input.stockQuantity,
          lowStockThreshold: input.lowStockThreshold,
          imageUrl: input.imageUrl || null,
          isActive: input.isActive ?? true,
          categoryId: category.id,
          brand: input.brand,
          hsnCode: input.hsnCode,
          gstRate: input.gstRate,
        },
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      });

      // If initial stock was specified, log an initial stock movement
      if (input.stockQuantity > 0) {
        await tx.stockMovement.create({
          data: {
            productId: product.id,
            movementType: 'INWARD',
            quantityDelta: input.stockQuantity,
            reason: 'Initial stock intake upon product catalog creation',
            createdByUserId: req.user?.userId,
          },
        });
      }

      return product;
    });

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      data: formatProductResponse(createdProduct),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const input = req.body as UpdateProductInput;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(`Product with ID "${id}" was not found.`, 404, 'PRODUCT_NOT_FOUND');
    }

    // If categoryId is provided, verify it exists
    let resolvedCategoryId = existing.categoryId;
    if (input.categoryId) {
      const category = await prisma.category.findFirst({
        where: {
          OR: [{ id: input.categoryId }, { slug: input.categoryId }],
        },
      });
      if (!category) {
        throw new AppError(`Category "${input.categoryId}" not found.`, 400, 'CATEGORY_NOT_FOUND');
      }
      resolvedCategoryId = category.id;
    }

    // If SKU is changed, check uniqueness
    if (input.sku && input.sku.toUpperCase() !== existing.sku) {
      const skuCheck = await prisma.product.findUnique({
        where: { sku: input.sku.toUpperCase() },
      });
      if (skuCheck) {
        throw new AppError(
          `A product with SKU "${input.sku}" already exists.`,
          409,
          'DUPLICATE_SKU'
        );
      }
    }

    // If slug is changed, check uniqueness
    if (input.slug && input.slug !== existing.slug) {
      const slugCheck = await prisma.product.findUnique({
        where: { slug: input.slug },
      });
      if (slugCheck) {
        throw new AppError(
          `A product with slug "${input.slug}" already exists.`,
          409,
          'DUPLICATE_SLUG'
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const product = await tx.product.update({
        where: { id },
        data: {
          ...(input.name !== undefined && { name: input.name }),
          ...(input.slug !== undefined && { slug: input.slug }),
          ...(input.sku !== undefined && { sku: input.sku.toUpperCase() }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.sellingPrice !== undefined && {
            sellingPrice: new Prisma.Decimal(input.sellingPrice),
          }),
          ...(input.costPrice !== undefined && {
            costPrice: new Prisma.Decimal(input.costPrice),
          }),
          ...(input.stockQuantity !== undefined && {
            stockQuantity: input.stockQuantity,
          }),
          ...(input.lowStockThreshold !== undefined && {
            lowStockThreshold: input.lowStockThreshold,
          }),
          ...(input.imageUrl !== undefined && { imageUrl: input.imageUrl || null }),
          ...(input.isActive !== undefined && { isActive: input.isActive }),
          ...(input.categoryId !== undefined && { categoryId: resolvedCategoryId }),
          ...(input.brand !== undefined && { brand: input.brand }),
          ...(input.hsnCode !== undefined && { hsnCode: input.hsnCode }),
          ...(input.gstRate !== undefined && { gstRate: input.gstRate }),
        },
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      });

      if (input.stockQuantity !== undefined && input.stockQuantity !== existing.stockQuantity) {
        const delta = input.stockQuantity - existing.stockQuantity;
        await tx.stockMovement.create({
          data: {
            productId: id,
            movementType: 'AUDIT_ADJUSTMENT',
            quantityDelta: delta,
            reason: 'Stock updated from Product Management console',
            createdByUserId: req.user?.userId,
          },
        });
      }

      return product;
    });

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      data: formatProductResponse(updated),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const permanent = req.query.permanent === 'true';

    const existing = await prisma.product.findUnique({
      where: { id },
      include: {
        _count: {
          select: { orderItems: true },
        },
      },
    });
    if (!existing) {
      throw new AppError(`Product with ID "${id}" was not found.`, 404, 'PRODUCT_NOT_FOUND');
    }

    if (permanent) {
      if (existing._count.orderItems > 0) {
        throw new AppError(
          `Cannot permanently delete "${existing.name}" because it is referenced in ${existing._count.orderItems} customer order(s). It can be deactivated instead.`,
          409,
          'PRODUCT_IN_ORDERS'
        );
      }

      await prisma.$transaction(async (tx) => {
        await tx.stockMovement.deleteMany({ where: { productId: id } });
        await tx.product.delete({ where: { id } });
      });

      return res.status(200).json({
        success: true,
        message: `Product "${existing.name}" permanently deleted.`,
        data: { id, deleted: true },
      });
    }

    // Soft delete (deactivate) to safely preserve order and stock history
    const deactivated = await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });

    return res.status(200).json({
      success: true,
      message: `Product "${existing.name}" deactivated successfully.`,
      data: { id: deactivated.id, isActive: deactivated.isActive },
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadProductImageHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new AppError('No image file uploaded. Please select an image.', 400, 'NO_FILE_UPLOADED');
    }

    const imageUrl = `/uploads/products/${req.file.filename}`;
    return res.status(201).json({
      success: true,
      message: 'Product image uploaded successfully.',
      data: {
        imageUrl,
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function adjustStock(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { movementType, quantityDelta, reason, referenceId } = req.body as AdjustStockInput;

    const result = await prisma.$transaction(async (tx) => {
      // Lock and fetch current product state
      const product = await tx.product.findUnique({
        where: { id },
      });

      if (!product) {
        throw new AppError(`Product with ID "${id}" was not found.`, 404, 'PRODUCT_NOT_FOUND');
      }

      // Check for duplicate referenceId to guarantee idempotency and prevent duplicate submissions
      if (referenceId) {
        const existingMovement = await tx.stockMovement.findFirst({
          where: { productId: id, referenceId },
        });
        if (existingMovement) {
          throw new AppError(
            `A stock movement with reference ID "${referenceId}" has already been processed for this product.`,
            409,
            'DUPLICATE_TRANSACTION'
          );
        }
      }

      const nextQuantity = product.stockQuantity + quantityDelta;

      if (nextQuantity < 0) {
        throw new AppError(
          `Insufficient stock. Current inventory is ${product.stockQuantity}, so adjusting by ${quantityDelta} would result in negative stock (${nextQuantity}).`,
          400,
          'INSUFFICIENT_STOCK'
        );
      }

      // 1. Update product quantity
      const updatedProduct = await tx.product.update({
        where: { id },
        data: { stockQuantity: nextQuantity },
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      });

      // 2. Insert audit log movement record
      const movement = await tx.stockMovement.create({
        data: {
          productId: id,
          movementType,
          quantityDelta,
          reason,
          referenceId,
          createdByUserId: req.user?.userId,
        },
      });

      return { updatedProduct, movement };
    });

    return res.status(200).json({
      success: true,
      message: `Stock successfully adjusted for ${result.updatedProduct.name}.`,
      data: {
        product: formatProductResponse(result.updatedProduct),
        movement: {
          id: result.movement.id,
          movementType: result.movement.movementType,
          quantityDelta: result.movement.quantityDelta,
          reason: result.movement.reason,
          referenceId: result.movement.referenceId,
          createdAt: result.movement.createdAt,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
