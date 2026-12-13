import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import {
  CreateCategoryInput,
  UpdateCategoryInput,
  CategoryQueryInput,
} from '../validators/category.validator';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatCategoryResponse(cat: any) {
  return {
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description,
    isActive: cat.isActive,
    productCount: cat._count?.products ?? 0,
    createdAt: cat.createdAt,
    updatedAt: cat.updatedAt,
  };
}

export async function getCategories(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as CategoryQueryInput;
    const where: Prisma.CategoryWhereInput = {};

    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }

    const categories = await prisma.category.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            products: {
              where: { isActive: true },
            },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      data: categories.map(formatCategoryResponse),
    });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const input = req.body as CreateCategoryInput;
    const baseSlug = input.slug || slugify(input.name);

    if (!baseSlug) {
      throw new AppError('Unable to generate a valid category slug from name.', 400, 'INVALID_SLUG');
    }

    let uniqueSlug = baseSlug;
    let counter = 1;
    while (await prisma.category.findUnique({ where: { slug: uniqueSlug } })) {
      uniqueSlug = `${baseSlug}-${counter++}`;
    }

    const created = await prisma.category.create({
      data: {
        name: input.name,
        slug: uniqueSlug,
        description: input.description || null,
        isActive: input.isActive ?? true,
      },
      include: {
        _count: {
          select: {
            products: {
              where: { isActive: true },
            },
          },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: `Category "${created.name}" created successfully.`,
      data: formatCategoryResponse(created),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const input = req.body as UpdateCategoryInput;

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(`Category with ID "${id}" not found.`, 404, 'CATEGORY_NOT_FOUND');
    }

    if (input.slug && input.slug !== existing.slug) {
      const slugConflict = await prisma.category.findUnique({ where: { slug: input.slug } });
      if (slugConflict) {
        throw new AppError(`A category with slug "${input.slug}" already exists.`, 409, 'DUPLICATE_SLUG');
      }
    }

    const updated = await prisma.category.update({
      where: { id },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.slug !== undefined && { slug: input.slug }),
        ...(input.description !== undefined && { description: input.description || null }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
      },
      include: {
        _count: {
          select: {
            products: {
              where: { isActive: true },
            },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: `Category "${updated.name}" updated successfully.`,
      data: formatCategoryResponse(updated),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const existing = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!existing) {
      throw new AppError(`Category with ID "${id}" not found.`, 404, 'CATEGORY_NOT_FOUND');
    }

    if (existing._count.products > 0) {
      throw new AppError(
        `Cannot delete "${existing.name}" because ${existing._count.products} product(s) are assigned to it. Deactivate the category or reassign those products first.`,
        409,
        'CATEGORY_IN_USE'
      );
    }

    await prisma.category.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: `Category "${existing.name}" deleted successfully.`,
      data: { id },
    });
  } catch (err) {
    next(err);
  }
}
