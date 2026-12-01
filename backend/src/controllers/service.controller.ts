import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import {
  CreateServiceInput,
  UpdateServiceInput,
  ServiceQueryInput,
} from '../validators/service.validator';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatServiceResponse(s: any) {
  return {
    id: s.id,
    name: s.name,
    slug: s.slug,
    description: s.description,
    serviceCategoryId: s.serviceCategoryId,
    category: s.serviceCategory
      ? {
          id: s.serviceCategory.id,
          name: s.serviceCategory.name,
          slug: s.serviceCategory.slug,
          description: s.serviceCategory.description,
        }
      : null,
    categoryName: s.serviceCategory?.name || '',
    categorySlug: s.serviceCategory?.slug || '',
    imageUrl: s.imageUrl,
    isActive: s.isActive,
    enquiryCount: s._count?.enquiries ?? 0,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

export async function getServices(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as ServiceQueryInput;
    const { category, search, isActive } = query;

    const where: Prisma.ServiceWhereInput = {};

    if (isActive !== undefined) {
      where.isActive = isActive;
    } else {
      where.isActive = true;
    }

    if (category && category !== 'all') {
      where.OR = [
        { serviceCategoryId: category },
        { serviceCategory: { slug: category } },
      ];
    }

    if (search && search.trim()) {
      const term = search.trim();
      where.AND = [
        {
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            { description: { contains: term, mode: 'insensitive' } },
          ],
        },
      ];
    }

    const services = await prisma.service.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        serviceCategory: {
          select: { id: true, name: true, slug: true, description: true },
        },
        _count: {
          select: { enquiries: true },
        },
      },
    });

    return res.status(200).json({
      success: true,
      data: services.map(formatServiceResponse),
    });
  } catch (err) {
    next(err);
  }
}

export async function getServiceCategories(req: Request, res: Response, next: NextFunction) {
  try {
    const categories = await prisma.serviceCategory.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            services: {
              where: { isActive: true },
            },
          },
        },
      },
    });

    const formatted = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      serviceCount: cat._count.services,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
    }));

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (err) {
    next(err);
  }
}

export async function getServiceBySlugOrId(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const service = await prisma.service.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
      include: {
        serviceCategory: {
          select: { id: true, name: true, slug: true, description: true },
        },
        _count: {
          select: { enquiries: true },
        },
      },
    });

    if (!service) {
      throw new AppError(`Service with ID or slug "${id}" not found`, 404, 'SERVICE_NOT_FOUND');
    }

    return res.status(200).json({
      success: true,
      data: formatServiceResponse(service),
    });
  } catch (err) {
    next(err);
  }
}

export async function createService(req: Request, res: Response, next: NextFunction) {
  try {
    const data = req.body as CreateServiceInput;

    // Check service category exists
    const category = await prisma.serviceCategory.findUnique({
      where: { id: data.serviceCategoryId },
    });

    if (!category) {
      throw new AppError('Service Category not found', 400, 'CATEGORY_NOT_FOUND');
    }

    let slug = data.slug ? slugify(data.slug) : slugify(data.name);

    // Ensure unique slug
    const existing = await prisma.service.findUnique({ where: { slug } });
    if (existing) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const service = await prisma.service.create({
      data: {
        name: data.name,
        slug,
        description: data.description,
        serviceCategoryId: data.serviceCategoryId,
        imageUrl: data.imageUrl || null,
        isActive: data.isActive ?? true,
      },
      include: {
        serviceCategory: {
          select: { id: true, name: true, slug: true, description: true },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Business service created successfully',
      data: formatServiceResponse(service),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateService(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const data = req.body as UpdateServiceInput;

    const existing = await prisma.service.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(`Service with ID "${id}" not found`, 404, 'SERVICE_NOT_FOUND');
    }

    if (data.serviceCategoryId) {
      const category = await prisma.serviceCategory.findUnique({
        where: { id: data.serviceCategoryId },
      });
      if (!category) {
        throw new AppError('Service Category not found', 400, 'CATEGORY_NOT_FOUND');
      }
    }

    let slug = existing.slug;
    if (data.slug && data.slug !== existing.slug) {
      slug = slugify(data.slug);
      const duplicateSlug = await prisma.service.findFirst({
        where: { slug, NOT: { id } },
      });
      if (duplicateSlug) {
        slug = `${slug}-${Date.now().toString().slice(-4)}`;
      }
    }

    const updated = await prisma.service.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        slug,
        ...(data.description ? { description: data.description } : {}),
        ...(data.serviceCategoryId ? { serviceCategoryId: data.serviceCategoryId } : {}),
        ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl || null } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
      include: {
        serviceCategory: {
          select: { id: true, name: true, slug: true, description: true },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Business service updated successfully',
      data: formatServiceResponse(updated),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteService(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const service = await prisma.service.findUnique({
      where: { id },
      include: {
        _count: {
          select: { enquiries: true },
        },
      },
    });

    if (!service) {
      throw new AppError(`Service with ID "${id}" not found`, 404, 'SERVICE_NOT_FOUND');
    }

    // If service has enquiry records, do a soft delete to maintain historical audit integrity
    if (service._count.enquiries > 0) {
      const softDeleted = await prisma.service.update({
        where: { id },
        data: { isActive: false },
      });
      return res.status(200).json({
        success: true,
        message: 'Service has active customer quotation enquiries. Deactivated service to preserve audit records.',
        data: { id: softDeleted.id, isActive: false },
      });
    }

    await prisma.service.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: 'Service deleted permanently',
      data: { id },
    });
  } catch (err) {
    next(err);
  }
}
