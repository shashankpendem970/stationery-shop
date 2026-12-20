import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';

export async function getAdminOverview(req: Request, res: Response, next: NextFunction) {
  try {
    const [
      totalProducts,
      activeProducts,
      totalServices,
      pendingEnquiries,
      totalCustomers,
      totalOrders,
      pendingOrders,
      totalPrintingOrders,
      pendingPrintingOrders,
      orderRevenueAgg,
      printingRevenueAgg,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { isActive: true } }),
      prisma.service.count({ where: { isActive: true } }),
      prisma.serviceEnquiry.count({ where: { status: 'PENDING' } }),
      prisma.customer.count(),
      prisma.order.count(),
      prisma.order.count({ where: { status: { in: ['pending', 'confirmed', 'processing'] } } }),
      prisma.printingOrder.count(),
      prisma.printingOrder.count({
        where: { status: { in: ['PENDING_REVIEW', 'ACCEPTED', 'PAYMENT_PENDING', 'PRINTING_IN_PROGRESS'] } },
      }),
      prisma.order.aggregate({
        _sum: { total: true },
        where: { status: { not: 'cancelled' } },
      }),
      prisma.printingOrder.aggregate({
        _sum: { confirmedTotal: true, estimatedTotal: true },
        where: { status: { notIn: ['CANCELLED', 'REJECTED'] } },
      }),
    ]);

    const lowStockProducts = await prisma.product.findMany({
      where: { isActive: true },
      select: { stockQuantity: true, lowStockThreshold: true },
    });
    const lowStockCount = lowStockProducts.filter(
      (p) => p.stockQuantity <= p.lowStockThreshold
    ).length;

    const totalRevenue =
      Number(orderRevenueAgg._sum?.total || 0) +
      Number(printingRevenueAgg._sum?.confirmedTotal ?? printingRevenueAgg._sum?.estimatedTotal ?? 0);

    return res.status(200).json({
      success: true,
      data: {
        totalProducts,
        activeProducts,
        lowStockCount,
        totalServices,
        pendingEnquiries,
        totalCustomers,
        totalOrders,
        pendingOrders,
        totalPrintingOrders,
        pendingPrintingOrders,
        totalRevenue,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminCustomers(req: Request, res: Response, next: NextFunction) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const customers = await prisma.customer.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
              { city: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: {
        user: {
          select: { isActive: true, createdAt: true },
        },
        orders: {
          select: { id: true, total: true, status: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: { orders: true, printingOrders: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return res.status(200).json({
      success: true,
      data: customers.map((c) => {
        const totalSpent = c.orders
          .filter((o) => o.status !== 'cancelled')
          .reduce((sum, o) => sum + Number(o.total), 0);
        return {
          id: c.id,
          name: c.name,
          email: c.email,
          phone: c.phone || '',
          street: c.street || '',
          city: c.city || '',
          state: c.state || '',
          pincode: c.pincode || '',
          isActive: c.user?.isActive ?? true,
          orderCount: c._count.orders,
          printingOrderCount: c._count.printingOrders,
          totalSpent,
          lastOrderAt: c.orders[0]?.createdAt || null,
          createdAt: c.createdAt,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminStaff(req: Request, res: Response, next: NextFunction) {
  try {
    const staff = await prisma.user.findMany({
      where: { role: { in: [Role.ADMIN, Role.CASHIER] } },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    return res.status(200).json({
      success: true,
      data: staff,
    });
  } catch (err) {
    next(err);
  }
}

export const updateStaffSchema = z.object({
  role: z.enum(['ADMIN', 'CASHIER']).optional(),
  isActive: z.boolean().optional(),
});

export async function updateAdminStaff(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const body = req.body as z.infer<typeof updateStaffSchema>;

    if (req.user && req.user.userId === id) {
      if (body.isActive === false || (body.role && body.role !== 'ADMIN')) {
        throw new AppError(
          'You cannot deactivate or demote your own active admin account.',
          400,
          'BAD_REQUEST'
        );
      }
    }

    const existing = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!existing || existing.role === Role.CUSTOMER) {
      throw new AppError('Staff account not found.', 404, 'NOT_FOUND');
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(body.role !== undefined ? { role: body.role as Role } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Staff account updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}
