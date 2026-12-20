import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(120),
  customerEmail: z.string().trim().email('Valid email is required').max(254),
  customerPhone: z.string().trim().min(8, 'Valid phone number is required').max(25),
  shippingStreet: z.string().trim().min(3, 'Street address is required').max(250),
  shippingCity: z.string().trim().min(2, 'City is required').max(100),
  shippingState: z.string().trim().min(2, 'State is required').max(100),
  shippingPincode: z.string().trim().min(4, 'Pincode is required').max(12),
  shippingLandmark: z.string().trim().max(200).optional(),
  paymentMethod: z.enum(['upi', 'cash', 'card']).default('upi'),
  notes: z.string().trim().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        name: z.string().trim().min(1).max(200),
        sku: z.string().trim().max(100).optional(),
        price: z.number().nonnegative(),
        quantity: z.number().int().min(1).max(999),
        imageUrl: z.string().optional().nullable(),
      })
    )
    .min(1, 'At least one item is required to place an order')
    .max(100, 'An order cannot contain more than 100 items'),
});

export async function createOrder(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Authentication required to place an order.', 401, 'UNAUTHORIZED');
    }

    const body = req.body as z.infer<typeof createOrderSchema>;
    const userId = req.user.userId;
    const userEmail = req.user.email.toLowerCase();

    // Look up authoritative product prices from DB where available
    const productIds = body.items.map((i) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      select: { id: true, name: true, sku: true, sellingPrice: true, imageUrl: true },
    });
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    const resolvedItems = body.items.map((item) => {
      const dbProduct = productMap.get(item.productId);
      const unitPrice = dbProduct ? Number(dbProduct.sellingPrice) : item.price;
      return {
        productId: dbProduct ? dbProduct.id : null,
        name: dbProduct ? dbProduct.name : item.name,
        sku: dbProduct ? dbProduct.sku : item.sku || item.productId,
        price: unitPrice,
        quantity: item.quantity,
        imageUrl: dbProduct ? dbProduct.imageUrl : item.imageUrl || null,
      };
    });

    const subtotal = resolvedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const tax = Math.round(subtotal * 0.12);
    const shipping = subtotal >= 999 ? 0 : 49;
    const total = subtotal + shipping;

    const orderNumber = `MT-${new Date().getFullYear()}-${Math.floor(
      100000 + Math.random() * 900000
    )}`;

    const created = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.upsert({
        where: { email: userEmail },
        update: {
          name: body.customerName,
          phone: body.customerPhone,
          street: body.shippingStreet,
          city: body.shippingCity,
          state: body.shippingState,
          pincode: body.shippingPincode,
          userId,
        },
        create: {
          name: body.customerName,
          email: userEmail,
          phone: body.customerPhone,
          street: body.shippingStreet,
          city: body.shippingCity,
          state: body.shippingState,
          pincode: body.shippingPincode,
          userId,
        },
      });

      return tx.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          customerName: body.customerName,
          customerEmail: userEmail,
          customerPhone: body.customerPhone,
          shippingStreet: body.shippingStreet,
          shippingCity: body.shippingCity,
          shippingState: body.shippingState,
          shippingPincode: body.shippingPincode,
          shippingLandmark: body.shippingLandmark,
          subtotal,
          tax,
          shipping,
          discount: 0,
          total,
          paymentMethod: body.paymentMethod,
          paymentStatus: 'pending',
          status: 'confirmed',
          notes: body.notes,
          items: {
            create: resolvedItems,
          },
        },
        include: {
          items: true,
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      data: {
        id: created.id,
        orderNumber: created.orderNumber,
        customerName: created.customerName,
        total: Number(created.total),
        subtotal: Number(created.subtotal),
        tax: Number(created.tax),
        shipping: Number(created.shipping),
        paymentMethod: created.paymentMethod,
        status: created.status,
        createdAt: created.createdAt,
        items: created.items.map((it) => ({
          id: it.id,
          name: it.name,
          quantity: it.quantity,
          price: Number(it.price),
          imageUrl: it.imageUrl,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyOrders(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const userId = req.user.userId;
    const userEmail = req.user.email.toLowerCase();

    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { customer: { userId } },
          { customerEmail: userEmail },
        ],
      },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: orders.map((ord) => ({
        id: ord.id,
        orderNumber: ord.orderNumber,
        customerName: ord.customerName,
        customerEmail: ord.customerEmail,
        customerPhone: ord.customerPhone,
        shippingStreet: ord.shippingStreet,
        shippingCity: ord.shippingCity,
        shippingState: ord.shippingState,
        shippingPincode: ord.shippingPincode,
        shippingLandmark: ord.shippingLandmark,
        notes: ord.notes,
        total: Number(ord.total),
        subtotal: Number(ord.subtotal),
        tax: Number(ord.tax),
        shipping: Number(ord.shipping),
        paymentMethod: ord.paymentMethod,
        paymentStatus: ord.paymentStatus,
        status: ord.status,
        createdAt: ord.createdAt,
        updatedAt: ord.updatedAt,
        items: ord.items.map((it) => ({
          id: it.id,
          name: it.name,
          sku: it.sku,
          quantity: it.quantity,
          price: Number(it.price),
          imageUrl: it.imageUrl,
        })),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export const updateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']).optional(),
  paymentStatus: z.enum(['pending', 'paid', 'refunded']).optional(),
});

export async function getAdminOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const where: Record<string, unknown> = {};
    if (status && status !== 'all') {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } },
        { customerEmail: { contains: search, mode: 'insensitive' } },
        { customerPhone: { contains: search, mode: 'insensitive' } },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      include: { items: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return res.status(200).json({
      success: true,
      data: orders.map((ord) => ({
        id: ord.id,
        orderNumber: ord.orderNumber,
        customerName: ord.customerName,
        customerEmail: ord.customerEmail,
        customerPhone: ord.customerPhone,
        shippingStreet: ord.shippingStreet,
        shippingCity: ord.shippingCity,
        shippingState: ord.shippingState,
        shippingPincode: ord.shippingPincode,
        shippingLandmark: ord.shippingLandmark,
        notes: ord.notes,
        total: Number(ord.total),
        subtotal: Number(ord.subtotal),
        tax: Number(ord.tax),
        shipping: Number(ord.shipping),
        paymentMethod: ord.paymentMethod,
        paymentStatus: ord.paymentStatus,
        status: ord.status,
        createdAt: ord.createdAt,
        updatedAt: ord.updatedAt,
        items: ord.items.map((it) => ({
          id: it.id,
          name: it.name,
          sku: it.sku,
          quantity: it.quantity,
          price: Number(it.price),
          imageUrl: it.imageUrl,
        })),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminOrderStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const body = req.body as z.infer<typeof updateOrderStatusSchema>;

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Order not found.', 404, 'NOT_FOUND');
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.paymentStatus !== undefined ? { paymentStatus: body.paymentStatus } : {}),
      },
      include: { items: true },
    });

    return res.status(200).json({
      success: true,
      message: 'Order updated successfully.',
      data: {
        id: updated.id,
        orderNumber: updated.orderNumber,
        status: updated.status,
        paymentStatus: updated.paymentStatus,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}
