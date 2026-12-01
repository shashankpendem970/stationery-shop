import { Request, Response, NextFunction } from 'express';
import { Prisma, ServiceEnquiryStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import {
  CreateEnquiryInput,
  UpdateEnquiryQuoteInput,
  EnquiryQueryInput,
} from '../validators/enquiry.validator';

export function formatEnquiryResponse(e: any) {
  return {
    id: e.id,
    enquiryNumber: e.enquiryNumber,
    serviceId: e.serviceId,
    serviceName: e.service?.name || '',
    serviceSlug: e.service?.slug || '',
    serviceCategory: e.service?.serviceCategory?.name || '',
    serviceCategorySlug: e.service?.serviceCategory?.slug || '',
    customerName: e.customerName,
    customerEmail: e.customerEmail,
    customerPhone: e.customerPhone,
    quantity: e.quantity,
    requirements: e.requirements,
    attachmentUrl: e.attachmentUrl,
    quotedPrice: e.quotedPrice !== null && e.quotedPrice !== undefined ? Number(e.quotedPrice) : null,
    status: e.status,
    adminNotes: e.adminNotes,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
  };
}

async function generateUniqueEnquiryNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  for (let attempts = 0; attempts < 10; attempts++) {
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const candidate = `ENQ-${currentYear}-${randomDigits}`;
    const existing = await prisma.serviceEnquiry.findUnique({
      where: { enquiryNumber: candidate },
    });
    if (!existing) {
      return candidate;
    }
  }
  return `ENQ-${currentYear}-${Date.now().toString().slice(-6)}`;
}

export async function createEnquiry(req: Request, res: Response, next: NextFunction) {
  try {
    const data = req.body as CreateEnquiryInput;

    // Resolve attachment URL from uploaded file or request body
    let attachmentUrl = data.attachmentUrl || null;
    if (req.file) {
      attachmentUrl = `/uploads/enquiries/${req.file.filename}`;
    }

    const service = await prisma.service.findUnique({
      where: { id: data.serviceId },
      include: {
        serviceCategory: {
          select: { id: true, name: true, slug: true },
        },
      },
    });

    if (!service) {
      throw new AppError(`Selected business service (ID: ${data.serviceId}) was not found`, 404, 'SERVICE_NOT_FOUND');
    }

    const enquiryNumber = await generateUniqueEnquiryNumber();

    const enquiry = await prisma.serviceEnquiry.create({
      data: {
        enquiryNumber,
        serviceId: data.serviceId,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        quantity: data.quantity ?? 1,
        requirements: data.requirements,
        attachmentUrl,
        status: ServiceEnquiryStatus.PENDING,
      },
      include: {
        service: {
          include: {
            serviceCategory: true,
          },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Service quotation enquiry submitted successfully. Our team will review and quote your request promptly.',
      data: formatEnquiryResponse(enquiry),
    });
  } catch (err) {
    next(err);
  }
}

export async function getEnquiries(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as EnquiryQueryInput;
    const { status, serviceId, search, page, limit } = query;

    const where: Prisma.ServiceEnquiryWhereInput = {};

    if (status && status !== 'all') {
      if (Object.values(ServiceEnquiryStatus).includes(status as ServiceEnquiryStatus)) {
        where.status = status as ServiceEnquiryStatus;
      }
    }

    if (serviceId) {
      where.serviceId = serviceId;
    }

    if (search && search.trim()) {
      const term = search.trim();
      where.OR = [
        { enquiryNumber: { contains: term, mode: 'insensitive' } },
        { customerName: { contains: term, mode: 'insensitive' } },
        { customerEmail: { contains: term, mode: 'insensitive' } },
        { customerPhone: { contains: term, mode: 'insensitive' } },
        { requirements: { contains: term, mode: 'insensitive' } },
        { service: { name: { contains: term, mode: 'insensitive' } } },
      ];
    }

    const skip = (page - 1) * limit;

    const [total, enquiries] = await Promise.all([
      prisma.serviceEnquiry.count({ where }),
      prisma.serviceEnquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          service: {
            include: {
              serviceCategory: true,
            },
          },
        },
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        enquiries: enquiries.map(formatEnquiryResponse),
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

export async function getEnquiryById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const enquiry = await prisma.serviceEnquiry.findFirst({
      where: {
        OR: [{ id }, { enquiryNumber: id }],
      },
      include: {
        service: {
          include: {
            serviceCategory: true,
          },
        },
      },
    });

    if (!enquiry) {
      throw new AppError(`Enquiry with ID or reference "${id}" not found`, 404, 'ENQUIRY_NOT_FOUND');
    }

    return res.status(200).json({
      success: true,
      data: formatEnquiryResponse(enquiry),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateEnquiryQuote(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const data = req.body as UpdateEnquiryQuoteInput;

    const existing = await prisma.serviceEnquiry.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppError(`Enquiry with ID "${id}" not found`, 404, 'ENQUIRY_NOT_FOUND');
    }

    const updatePayload: Prisma.ServiceEnquiryUpdateInput = {};

    if (data.quotedPrice !== undefined) {
      updatePayload.quotedPrice = data.quotedPrice !== null ? new Prisma.Decimal(data.quotedPrice) : null;
      // If setting a quotation price and status is still PENDING, update status to QUOTED automatically
      if (data.quotedPrice !== null && existing.status === ServiceEnquiryStatus.PENDING && !data.status) {
        updatePayload.status = ServiceEnquiryStatus.QUOTED;
      }
    }

    if (data.status !== undefined) {
      updatePayload.status = data.status;
    }

    if (data.adminNotes !== undefined) {
      updatePayload.adminNotes = data.adminNotes;
    }

    const updated = await prisma.serviceEnquiry.update({
      where: { id },
      data: updatePayload,
      include: {
        service: {
          include: {
            serviceCategory: true,
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Service quotation enquiry updated successfully',
      data: formatEnquiryResponse(updated),
    });
  } catch (err) {
    next(err);
  }
}
