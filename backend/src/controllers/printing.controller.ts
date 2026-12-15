import fs from 'fs';
import path from 'path';
import { Request, Response, NextFunction } from 'express';
import {
  Prisma,
  PrintingOrderStatus,
  PrintingOrderType,
  PrintingPaymentMethod,
  PrintingPaymentStatus,
} from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import {
  calculatePrintingPrice,
  canAdjustOrderPrice,
  formatPricingConfig,
  getActivePricingConfig,
  getAllowedNextStatuses,
  isValidStatusTransition,
} from '../lib/printingPricing';
import {
  deleteFromPrivateStorage,
  inspectAndValidateDocumentBuffer,
  resolvePrivateStoragePath,
  signDocumentUploadToken,
  verifyDocumentUploadToken,
  writeDocumentToPrivateStorage,
} from '../lib/printingStorage';

function formatDocument(doc: any, includeUploadToken = false) {
  return {
    id: doc.id,
    orderId: doc.orderId,
    originalName: doc.originalName,
    mimeType: doc.mimeType,
    extension: doc.extension,
    sizeBytes: doc.sizeBytes,
    detectedPages: doc.detectedPages,
    pageCount: doc.pageCount,
    pageCountSource: doc.pageCountSource,
    createdAt: doc.createdAt,
    ...(includeUploadToken
      ? { uploadToken: signDocumentUploadToken(doc.id, doc.sha256) }
      : {}),
  };
}

function formatPrintingOrder(order: any) {
  const effectiveTotal =
    order.confirmedTotal !== null && order.confirmedTotal !== undefined
      ? Number(order.confirmedTotal)
      : Number(order.estimatedTotal);

  const isRegistered = Boolean(
    order.customer?.userId || (order.user && order.user.role === 'CUSTOMER')
  );
  const customerAccountType: 'Registered' | 'Guest' = isRegistered ? 'Registered' : 'Guest';
  const customerUniqueId: string | null = order.customerId || order.userId || null;

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    customerId: order.customerId,
    customerUniqueId,
    customerAccountType,
    customerFullName: isRegistered
      ? order.customer?.name || order.user?.name || order.customerName
      : order.customerName,
    customerRegisteredEmail: isRegistered
      ? order.customer?.email || order.user?.email || order.customerEmail
      : order.customerEmail,
    customerRegisteredPhone: isRegistered
      ? order.customer?.phone || order.customerPhone
      : order.customerPhone,
    orderType: order.orderType,
    copies: order.copies,
    totalPages: order.totalPages,
    colorMode: order.colorMode,
    paperSize: order.paperSize,
    printingSide: order.printingSide,
    reductionPercent: order.reductionPercent ?? null,
    pageRange: order.pageRange ?? null,
    binding: order.binding,
    lamination: order.lamination,
    stickFile: order.stickFile,
    urgentPriority: order.urgentPriority,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    instructions: order.instructions,
    fulfilmentMethod: order.fulfilmentMethod,
    printingCharges: Number(order.printingCharges),
    additionalCharges: Number(order.additionalCharges),
    bulkDiscountAmount: Number(order.bulkDiscountAmount),
    estimatedTotal: Number(order.estimatedTotal),
    confirmedTotal:
      order.confirmedTotal !== null && order.confirmedTotal !== undefined
        ? Number(order.confirmedTotal)
        : null,
    effectiveTotal,
    isPriceConfirmed: order.isPriceConfirmed,
    requiresStaffReview: order.requiresStaffReview,
    pricingSnapshot: order.pricingSnapshot,
    status: order.status,
    allowedNextStatuses: getAllowedNextStatuses(order.status),
    canAdjustPrice: canAdjustOrderPrice(order.status, order.paymentStatus),
    rejectionReason: order.rejectionReason,
    adminNotes: order.adminNotes,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paymentProvider: order.paymentProvider ?? null,
    paymentReference: order.paymentReference,
    paymentVerifiedByUserId: order.paymentVerifiedByUserId ?? null,
    paymentVerifiedByName: order.paymentVerifiedByName ?? null,
    paymentRejectionReason: order.paymentRejectionReason ?? null,
    paymentRejectedAt: order.paymentRejectedAt ?? null,
    paidAt: order.paidAt,
    readyAt: order.readyAt,
    completedAt: order.completedAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    documents: Array.isArray(order.documents)
      ? order.documents.map((d: any) => formatDocument(d, false))
      : [],
    statusHistory: Array.isArray(order.statusHistory)
      ? order.statusHistory.map((h: any) => ({
          id: h.id,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          note: h.note,
          changedByUserId: h.changedByUserId,
          changedByName: h.changedByUser?.name || null,
          createdAt: h.createdAt,
        }))
      : [],
  };
}

async function nextSequentialPrintingOrderNumber(tx: Prisma.TransactionClient): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `PRT-${year}-`;

  while (true) {
    const rows = await tx.$queryRaw<Array<{ lastValue: number }>>`
      INSERT INTO "printing_order_sequences" ("year", "lastValue")
      VALUES (
        ${year},
        COALESCE(
          (SELECT COUNT(*)::int FROM "printing_orders" WHERE "orderNumber" LIKE ${`${prefix}%`}),
          0
        ) + 1
      )
      ON CONFLICT ("year") DO UPDATE
      SET "lastValue" = "printing_order_sequences"."lastValue" + 1
      RETURNING "lastValue";
    `;

    const seq = rows[0]?.lastValue ?? 1;
    const candidate = `${prefix}${String(seq).padStart(6, '0')}`;
    const existing = await tx.printingOrder.findUnique({
      where: { orderNumber: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }
}

function canUserAccessOrder(
  user: { userId: string; email: string; role: string },
  order: { userId: string; customerEmail: string }
): boolean {
  if (user.role === 'ADMIN' || user.role === 'CASHIER') return true;
  return (
    order.userId === user.userId ||
    order.customerEmail.toLowerCase() === user.email.toLowerCase()
  );
}

export async function getPricingConfig(req: Request, res: Response, next: NextFunction) {
  try {
    const config = await getActivePricingConfig();
    return res.status(200).json({
      success: true,
      data: config,
    });
  } catch (err) {
    next(err);
  }
}

export async function updatePricingConfig(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.body;
    await getActivePricingConfig();

    const decimalFields = [
      'bwPerPageA4',
      'colourPerPageA4',
      'mixedPerPageA4',
      'a3BwPerPage',
      'a3ColourPerPage',
      'a3MixedPerPage',
      'letterBwPerPage',
      'letterColourPerPage',
      'letterMixedPerPage',
      'miniXeroxPhotoPerUnit',
      'doubleSidedDiscountPercent',
      'spiralBindingCharge',
      'thermalBindingCharge',
      'laminationCharge',
      'stickFileCharge',
      'urgentPriorityCharge',
      'bulkDiscountPercent',
    ] as const;

    const updateData: Prisma.PrintingPricingConfigUpdateInput = {
      updatedByUserId: req.user?.userId || null,
    };

    for (const field of decimalFields) {
      if (body[field] !== undefined) {
        (updateData as any)[field] = new Prisma.Decimal(Number(body[field]).toFixed(2));
      }
    }

    if (body.bulkDiscountThresholdPages !== undefined) {
      updateData.bulkDiscountThresholdPages = body.bulkDiscountThresholdPages;
    }
    if (body.maxFileSizeMb !== undefined) {
      updateData.maxFileSizeMb = body.maxFileSizeMb;
    }
    if (body.maxFilesPerOrder !== undefined) {
      updateData.maxFilesPerOrder = body.maxFilesPerOrder;
    }

    const updated = await prisma.printingPricingConfig.update({
      where: { key: 'default' },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: 'Printing pricing configuration updated successfully.',
      data: formatPricingConfig(updated),
    });
  } catch (err) {
    next(err);
  }
}

export async function calculatePricePreview(req: Request, res: Response, next: NextFunction) {
  try {
    const config = await getActivePricingConfig();
    const breakdown = calculatePrintingPrice(req.body, config);
    return res.status(200).json({
      success: true,
      data: breakdown,
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadPrintingDocument(req: Request, res: Response, next: NextFunction) {
  let storedPath: string | null = null;
  try {
    if (!req.file) {
      throw new AppError('No document file was received.', 400, 'MISSING_FILE');
    }

    const inspected = await inspectAndValidateDocumentBuffer(
      req.file.originalname,
      req.file.mimetype,
      req.file.buffer
    );

    const written = writeDocumentToPrivateStorage(
      req.file.originalname,
      inspected.extension,
      req.file.buffer
    );
    storedPath = written.storagePath;

    const doc = await prisma.printingDocument.create({
      data: {
        uploadedByUserId: req.user?.userId || null,
        originalName: path.basename(req.file.originalname).slice(0, 220),
        storedFilename: written.storedFilename,
        storagePath: written.storagePath,
        mimeType: inspected.canonicalMimeType,
        extension: inspected.extension,
        sizeBytes: req.file.size,
        sha256: inspected.sha256,
        detectedPages: inspected.detectedPages,
        pageCount: inspected.pageCount,
        pageCountSource: inspected.pageCountSource,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Document uploaded and verified securely.',
      data: formatDocument(doc, true),
    });
  } catch (err) {
    if (storedPath) {
      deleteFromPrivateStorage(storedPath);
    }
    next(err);
  }
}

export async function deleteStagedDocument(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const uploadToken =
      (req.headers['x-upload-token'] as string | undefined) ||
      (req.body?.uploadToken as string | undefined) ||
      (req.query?.uploadToken as string | undefined);

    const doc = await prisma.printingDocument.findUnique({ where: { id } });
    if (!doc) {
      throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
    }

    if (doc.orderId) {
      throw new AppError(
        'Cannot delete a document already attached to a submitted order.',
        409,
        'DOCUMENT_LOCKED'
      );
    }

    const isOwnerByUser = Boolean(
      req.user &&
        (req.user.role === 'ADMIN' ||
          (doc.uploadedByUserId && doc.uploadedByUserId === req.user.userId))
    );
    const hasValidToken = Boolean(
      uploadToken && verifyDocumentUploadToken(doc.id, doc.sha256, uploadToken)
    );

    if (!isOwnerByUser && !hasValidToken) {
      throw new AppError(
        'You are not authorized to remove this staged document.',
        403,
        'FORBIDDEN'
      );
    }

    await prisma.printingDocument.delete({ where: { id: doc.id } });
    deleteFromPrivateStorage(doc.storagePath);

    return res.status(200).json({
      success: true,
      message: 'Document removed successfully.',
      data: { id: doc.id },
    });
  } catch (err) {
    next(err);
  }
}

export async function downloadPrintingDocument(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const { id } = req.params;
    const doc = await prisma.printingDocument.findUnique({
      where: { id },
      include: {
        order: {
          select: {
            id: true,
            userId: true,
            customerEmail: true,
          },
        },
      },
    });

    if (!doc) {
      throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
    }

    const isStaff = req.user.role === 'ADMIN' || req.user.role === 'CASHIER';
    const isOrderOwner = doc.order ? canUserAccessOrder(req.user, doc.order) : false;
    const isStagedUploader = !doc.order && doc.uploadedByUserId === req.user.userId;

    if (!isStaff && !isOrderOwner && !isStagedUploader) {
      throw new AppError(
        'Access forbidden. You do not have permission to access this document.',
        403,
        'FORBIDDEN'
      );
    }

    const absPath = resolvePrivateStoragePath(doc.storagePath);
    if (!fs.existsSync(absPath)) {
      throw new AppError(
        'Document file is no longer available on storage.',
        404,
        'FILE_MISSING'
      );
    }

    const safeDownloadName = doc.originalName.replace(/["\r\n]/g, '_');
    res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);

    const stream = fs.createReadStream(absPath);
    stream.on('error', (err) => next(err));
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
}

export async function createPrintingOrder(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Please sign in to submit your printing order.', 401, 'UNAUTHORIZED');
    }

    const user = req.user;
    const body = req.body;
    const config = await getActivePricingConfig();

    // Prevent duplicate submissions via idempotencyKey
    if (body.idempotencyKey) {
      const existingOrder = await prisma.printingOrder.findUnique({
        where: { idempotencyKey: body.idempotencyKey },
        include: {
          documents: true,
          statusHistory: {
            orderBy: { createdAt: 'asc' },
            include: { changedByUser: { select: { name: true } } },
          },
        },
      });

      if (existingOrder) {
        if (existingOrder.userId !== user.userId) {
          throw new AppError('Duplicate request conflict.', 409, 'IDEMPOTENCY_CONFLICT');
        }
        return res.status(200).json({
          success: true,
          message: 'Printing order already submitted.',
          data: formatPrintingOrder(existingOrder),
        });
      }
    }

    if (body.documents.length > config.maxFilesPerOrder) {
      throw new AppError(
        `You can attach at most ${config.maxFilesPerOrder} files per printing order.`,
        400,
        'TOO_MANY_FILES'
      );
    }

    // Deduplicate document IDs
    const uniqueDocIds = Array.from(
      new Set<string>(body.documents.map((d: any) => d.documentId))
    );
    if (uniqueDocIds.length !== body.documents.length) {
      throw new AppError('Duplicate document entries detected in order.', 400, 'DUPLICATE_DOCUMENTS');
    }

    const dbDocs = await prisma.printingDocument.findMany({
      where: { id: { in: uniqueDocIds } },
    });

    if (dbDocs.length !== uniqueDocIds.length) {
      throw new AppError(
        'One or more uploaded documents could not be found. Please re-upload and try again.',
        400,
        'DOCUMENT_NOT_FOUND'
      );
    }

    const docMap = new Map(dbDocs.map((d) => [d.id, d]));

    let totalPages = 0;
    let hasManualPageCount = false;
    const docPageUpdates: Array<{ id: string; pageCount: number }> = [];

    for (const item of body.documents) {
      const dbDoc = docMap.get(item.documentId)!;
      if (dbDoc.orderId) {
        throw new AppError(
          `Document "${dbDoc.originalName}" has already been submitted with another order.`,
          409,
          'DOCUMENT_ALREADY_USED'
        );
      }

      if (!verifyDocumentUploadToken(dbDoc.id, dbDoc.sha256, item.uploadToken)) {
        throw new AppError(
          `Invalid verification token for document "${dbDoc.originalName}".`,
          403,
          'INVALID_DOCUMENT_TOKEN'
        );
      }

      let resolvedPages = dbDoc.pageCount;
      if (dbDoc.pageCountSource === 'AUTO_PDF' && dbDoc.detectedPages) {
        // Authoritative server-detected PDF page count cannot be overridden downward
        resolvedPages = dbDoc.detectedPages;
      } else {
        resolvedPages = item.pageCount ? Math.max(1, Number(item.pageCount)) : dbDoc.pageCount;
        if (dbDoc.pageCountSource === 'MANUAL') {
          hasManualPageCount = true;
        }
      }

      totalPages += resolvedPages;
      if (resolvedPages !== dbDoc.pageCount) {
        docPageUpdates.push({ id: dbDoc.id, pageCount: resolvedPages });
      }
    }

    const breakdown = calculatePrintingPrice(
      {
        orderType: body.orderType,
        totalPages,
        copies: body.copies,
        colorMode: body.colorMode,
        paperSize: body.paperSize,
        printingSide: body.printingSide,
        binding: body.binding,
        lamination: body.lamination,
        stickFile: body.stickFile,
        urgentPriority: body.urgentPriority,
        hasManualPageCount,
        reductionPercent: body.reductionPercent ?? null,
        pageRange: body.pageRange ?? null,
      },
      config
    );

    const createdOrder = await prisma.$transaction(async (tx) => {
      const orderNumber = await nextSequentialPrintingOrderNumber(tx);

      // Ensure Customer record exists and is linked to this User
      const customer = await tx.customer.upsert({
        where: { email: user.email.toLowerCase() },
        update: {
          name: body.customerName.trim(),
          phone: body.customerPhone.trim(),
          userId: user.userId,
        },
        create: {
          name: body.customerName.trim(),
          email: user.email.toLowerCase(),
          phone: body.customerPhone.trim(),
          userId: user.userId,
        },
      });

      const order = await tx.printingOrder.create({
        data: {
          orderNumber,
          idempotencyKey: body.idempotencyKey || null,
          userId: user.userId,
          customerId: customer.id,
          orderType: body.orderType,
          copies: body.copies,
          totalPages,
          colorMode: body.colorMode,
          paperSize: body.paperSize,
          printingSide: body.printingSide,
          reductionPercent:
            body.orderType === PrintingOrderType.MICRO_XEROX
              ? body.reductionPercent ?? 75
              : null,
          pageRange:
            body.orderType === PrintingOrderType.MICRO_XEROX
              ? body.pageRange?.trim() || 'All pages'
              : null,
          binding: body.binding,
          lamination: body.lamination,
          stickFile: body.stickFile,
          urgentPriority: body.urgentPriority,
          customerName: body.customerName.trim(),
          customerEmail: user.email.toLowerCase(),
          customerPhone: body.customerPhone.trim(),
          instructions: body.instructions?.trim() || null,
          fulfilmentMethod: 'COUNTER_PICKUP',
          printingCharges: new Prisma.Decimal(breakdown.printingCharges.toFixed(2)),
          additionalCharges: new Prisma.Decimal(breakdown.additionalCharges.toFixed(2)),
          bulkDiscountAmount: new Prisma.Decimal(breakdown.bulkDiscountAmount.toFixed(2)),
          estimatedTotal: new Prisma.Decimal(breakdown.estimatedTotal.toFixed(2)),
          confirmedTotal: null,
          isPriceConfirmed: false,
          requiresStaffReview: breakdown.requiresStaffReview,
          pricingSnapshot: breakdown as unknown as Prisma.InputJsonValue,
          status: PrintingOrderStatus.PENDING_REVIEW,
          paymentMethod: body.paymentMethod,
          paymentProvider: body.paymentProvider?.trim() || null,
          paymentReference: body.paymentReference?.trim() || null,
          paymentStatus:
            body.paymentMethod === PrintingPaymentMethod.UPI ||
            body.paymentMethod === PrintingPaymentMethod.QR_CODE
              ? PrintingPaymentStatus.PENDING_VERIFICATION
              : PrintingPaymentStatus.PENDING,
        },
      });

      for (const upd of docPageUpdates) {
        await tx.printingDocument.update({
          where: { id: upd.id },
          data: { pageCount: upd.pageCount },
        });
      }

      await tx.printingDocument.updateMany({
        where: { id: { in: uniqueDocIds } },
        data: {
          orderId: order.id,
          uploadedByUserId: user.userId,
        },
      });

      await tx.printingOrderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: null,
          toStatus: PrintingOrderStatus.PENDING_REVIEW,
          note: 'Digital printing order submitted by customer for workshop review.',
          changedByUserId: user.userId,
        },
      });

      return tx.printingOrder.findUniqueOrThrow({
        where: { id: order.id },
        include: {
          documents: { orderBy: { createdAt: 'asc' } },
          statusHistory: {
            orderBy: { createdAt: 'asc' },
            include: { changedByUser: { select: { name: true } } },
          },
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: 'Printing order submitted successfully.',
      data: formatPrintingOrder(createdOrder),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyPrintingOrders(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const orders = await prisma.printingOrder.findMany({
      where: {
        OR: [
          { userId: req.user.userId },
          { customerEmail: { equals: req.user.email, mode: 'insensitive' } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        documents: { orderBy: { createdAt: 'asc' } },
        statusHistory: {
          orderBy: { createdAt: 'asc' },
          include: { changedByUser: { select: { name: true } } },
        },
      },
    });

    return res.status(200).json({
      success: true,
      data: orders.map(formatPrintingOrder),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPrintingOrderById(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const { id } = req.params;
    const order = await prisma.printingOrder.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
      },
      include: {
        documents: { orderBy: { createdAt: 'asc' } },
        statusHistory: {
          orderBy: { createdAt: 'asc' },
          include: { changedByUser: { select: { name: true } } },
        },
      },
    });

    if (!order) {
      throw new AppError('Printing order not found.', 404, 'PRINTING_ORDER_NOT_FOUND');
    }

    if (!canUserAccessOrder(req.user, order)) {
      throw new AppError('You do not have permission to view this order.', 403, 'FORBIDDEN');
    }

    return res.status(200).json({
      success: true,
      data: formatPrintingOrder(order),
    });
  } catch (err) {
    next(err);
  }
}

export async function payPrintingOrder(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const { id } = req.params;
    const { paymentMethod, paymentProvider, paymentReference } = req.body as {
      paymentMethod: PrintingPaymentMethod;
      paymentProvider?: string;
      paymentReference?: string;
    };

    const user = req.user;

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.printingOrder.findUnique({ where: { id } });
      if (!order) {
        throw new AppError('Printing order not found.', 404, 'PRINTING_ORDER_NOT_FOUND');
      }

      if (!canUserAccessOrder(user, order)) {
        throw new AppError('You are not authorized to update payment for this order.', 403, 'FORBIDDEN');
      }

      if (
        order.status === PrintingOrderStatus.REJECTED ||
        order.status === PrintingOrderStatus.CANCELLED ||
        order.status === PrintingOrderStatus.COMPLETED
      ) {
        throw new AppError(
          `Payment cannot be submitted for an order in "${order.status}" status.`,
          400,
          'INVALID_ORDER_STATE'
        );
      }

      if (order.paymentStatus === PrintingPaymentStatus.PAID) {
        throw new AppError(
          'This printing order has already been paid.',
          409,
          'ALREADY_PAID'
        );
      }

      if (
        paymentMethod === PrintingPaymentMethod.UPI ||
        paymentMethod === PrintingPaymentMethod.QR_CODE
      ) {
        const cleanRef = (paymentReference || '').trim();
        if (cleanRef.length < 4) {
          throw new AppError(
            'Please provide a valid UPI transaction reference or VPA confirmation ID (min 4 characters).',
            400,
            'PAYMENT_REFERENCE_REQUIRED'
          );
        }

        if (
          order.paymentReference &&
          order.paymentReference === cleanRef &&
          order.paymentStatus !== PrintingPaymentStatus.FAILED
        ) {
          throw new AppError(
            'This UPI payment reference has already been submitted for verification.',
            409,
            'DUPLICATE_PAYMENT_SUBMISSION'
          );
        }

        const nextStatus =
          order.status === PrintingOrderStatus.ACCEPTED
            ? PrintingOrderStatus.PAYMENT_PENDING
            : order.status;

        const saved = await tx.printingOrder.update({
          where: { id: order.id },
          data: {
            paymentMethod,
            paymentProvider: paymentProvider?.trim() || order.paymentProvider || null,
            paymentReference: cleanRef,
            paymentStatus: PrintingPaymentStatus.PENDING_VERIFICATION,
            paymentRejectionReason: null,
            paymentRejectedAt: null,
            status: nextStatus,
          },
        });

        await tx.printingOrderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: order.status,
            toStatus: nextStatus,
            note: `Customer submitted ${paymentMethod === PrintingPaymentMethod.QR_CODE ? 'QR Code' : 'UPI'} payment reference (${cleanRef}) — pending admin verification.`,
            changedByUserId: user.userId,
          },
        });

        return tx.printingOrder.findUniqueOrThrow({
          where: { id: saved.id },
          include: {
            documents: { orderBy: { createdAt: 'asc' } },
            statusHistory: {
              orderBy: { createdAt: 'asc' },
              include: { changedByUser: { select: { name: true } } },
            },
          },
        });
      }

      // Counter cash selected: keep paymentStatus PENDING until collected at counter
      const saved = await tx.printingOrder.update({
        where: { id: order.id },
        data: {
          paymentMethod: PrintingPaymentMethod.COUNTER_CASH,
        },
      });

      await tx.printingOrderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: order.status,
          note: 'Customer selected Pay at Shop Counter on collection.',
          changedByUserId: user.userId,
        },
      });

      return tx.printingOrder.findUniqueOrThrow({
        where: { id: saved.id },
        include: {
          documents: { orderBy: { createdAt: 'asc' } },
          statusHistory: {
            orderBy: { createdAt: 'asc' },
            include: { changedByUser: { select: { name: true } } },
          },
        },
      });
    });

    return res.status(200).json({
      success: true,
      message:
        paymentMethod === PrintingPaymentMethod.UPI
          ? 'UPI payment reference recorded and queued for shop verification.'
          : 'Counter payment preference saved.',
      data: formatPrintingOrder(updated),
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelMyPrintingOrder(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const { id } = req.params;
    const reason = (req.body?.reason || 'Cancelled by customer').trim();
    const user = req.user;

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.printingOrder.findUnique({ where: { id } });
      if (!order) {
        throw new AppError('Printing order not found.', 404, 'PRINTING_ORDER_NOT_FOUND');
      }

      if (!canUserAccessOrder(user, order)) {
        throw new AppError('You are not authorized to cancel this order.', 403, 'FORBIDDEN');
      }

      const cancellable: PrintingOrderStatus[] = [
        PrintingOrderStatus.PENDING_REVIEW,
        PrintingOrderStatus.ACCEPTED,
        PrintingOrderStatus.PAYMENT_PENDING,
      ];

      if (!cancellable.includes(order.status) || order.paymentStatus === PrintingPaymentStatus.PAID) {
        throw new AppError(
          'This order can no longer be cancelled online. Please contact the store counter.',
          400,
          'CANNOT_CANCEL_ORDER'
        );
      }

      await tx.printingOrder.update({
        where: { id: order.id },
        data: {
          status: PrintingOrderStatus.CANCELLED,
          rejectionReason: reason,
        },
      });

      await tx.printingOrderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: PrintingOrderStatus.CANCELLED,
          note: reason,
          changedByUserId: user.userId,
        },
      });

      return tx.printingOrder.findUniqueOrThrow({
        where: { id: order.id },
        include: {
          documents: { orderBy: { createdAt: 'asc' } },
          statusHistory: {
            orderBy: { createdAt: 'asc' },
            include: { changedByUser: { select: { name: true } } },
          },
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Printing order cancelled.',
      data: formatPrintingOrder(updated),
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminPrintingOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as any;
    const status = query.status as string | undefined;
    const search = query.search as string | undefined;
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 25;

    const where: Prisma.PrintingOrderWhereInput = {};

    if (
      status &&
      status !== 'all' &&
      Object.values(PrintingOrderStatus).includes(status as PrintingOrderStatus)
    ) {
      where.status = status as PrintingOrderStatus;
    }

    if (search && search.trim()) {
      const term = search.trim();
      where.OR = [
        { orderNumber: { contains: term, mode: 'insensitive' } },
        { customerId: { equals: term } },
        { userId: { equals: term } },
        { customerName: { contains: term, mode: 'insensitive' } },
        { customerEmail: { contains: term, mode: 'insensitive' } },
        { customerPhone: { contains: term, mode: 'insensitive' } },
        { paymentReference: { contains: term, mode: 'insensitive' } },
        { documents: { some: { originalName: { contains: term, mode: 'insensitive' } } } },
      ];
    }

    const skip = (page - 1) * limit;

    const [total, orders, groupedCounts] = await Promise.all([
      prisma.printingOrder.count({ where }),
      prisma.printingOrder.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          customer: {
            select: { id: true, name: true, email: true, phone: true, userId: true },
          },
          user: {
            select: { id: true, name: true, email: true, role: true },
          },
          documents: { orderBy: { createdAt: 'asc' } },
          statusHistory: {
            orderBy: { createdAt: 'asc' },
            include: { changedByUser: { select: { name: true } } },
          },
        },
      }),
      prisma.printingOrder.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const row of groupedCounts) {
      statusCounts[row.status] = row._count.status;
    }

    return res.status(200).json({
      success: true,
      data: {
        orders: orders.map(formatPrintingOrder),
        statusCounts,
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

export async function adminUpdatePrintingOrder(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const staffUser = req.user;
    const { id } = req.params;
    const body = req.body as {
      status?: PrintingOrderStatus;
      confirmedTotal?: number | null;
      isPriceConfirmed?: boolean;
      rejectionReason?: string | null;
      adminNotes?: string | null;
      paymentStatus?: PrintingPaymentStatus;
      paymentMethod?: PrintingPaymentMethod;
      paymentProvider?: string | null;
      paymentReference?: string | null;
      paymentRejectionReason?: string | null;
      paidAt?: Date | null;
    };

    // Only authenticated ADMIN users may confirm or reject payments
    if (body.paymentStatus !== undefined || body.status === PrintingOrderStatus.PAID) {
      if (staffUser.role !== 'ADMIN') {
        throw new AppError(
          'Access forbidden. Only an authenticated administrator can confirm or reject payments.',
          403,
          'FORBIDDEN'
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.printingOrder.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError('Printing order not found.', 404, 'PRINTING_ORDER_NOT_FOUND');
      }

      const updateData: Prisma.PrintingOrderUpdateInput = {};
      const historyNotes: string[] = [];

      // 1. Price adjustment / confirmation check
      if (body.confirmedTotal !== undefined) {
        if (!canAdjustOrderPrice(existing.status, existing.paymentStatus)) {
          throw new AppError(
            `Pricing cannot be modified once an order is ${existing.paymentStatus === 'PAID' ? 'paid' : existing.status}.`,
            400,
            'PRICE_LOCKED'
          );
        }
        updateData.confirmedTotal =
          body.confirmedTotal !== null
            ? new Prisma.Decimal(Number(body.confirmedTotal).toFixed(2))
            : null;
        updateData.isPriceConfirmed = body.confirmedTotal !== null;
        if (body.confirmedTotal !== null) {
          historyNotes.push(
            `Confirmed final price set to ₹${Number(body.confirmedTotal).toFixed(2)}`
          );
        }
      } else if (body.isPriceConfirmed === true && !existing.isPriceConfirmed) {
        updateData.isPriceConfirmed = true;
        if (existing.confirmedTotal === null) {
          updateData.confirmedTotal = existing.estimatedTotal;
        }
        historyNotes.push('Estimated price confirmed by staff');
      }

      // 2. Payment update check
      let nextPaymentStatus = existing.paymentStatus;
      if (body.paymentMethod !== undefined) {
        updateData.paymentMethod = body.paymentMethod;
      }
      if (body.paymentProvider !== undefined) {
        updateData.paymentProvider = body.paymentProvider?.trim() || null;
      }
      if (body.paymentReference !== undefined) {
        updateData.paymentReference = body.paymentReference?.trim() || null;
      }

      if (
        existing.paymentStatus === PrintingPaymentStatus.PAID &&
        (body.paymentStatus === PrintingPaymentStatus.PAID ||
          body.status === PrintingOrderStatus.PAID)
      ) {
        throw new AppError(
          'Payment has already been confirmed as PAID for this order.',
          409,
          'ALREADY_PAID'
        );
      }

      if (body.paymentStatus !== undefined && body.paymentStatus !== existing.paymentStatus) {
        if (
          existing.paymentStatus === PrintingPaymentStatus.PAID &&
          (body.paymentStatus === PrintingPaymentStatus.PENDING ||
            body.paymentStatus === PrintingPaymentStatus.PENDING_VERIFICATION ||
            body.paymentStatus === PrintingPaymentStatus.FAILED)
        ) {
          throw new AppError(
            'A paid order cannot be reverted back to unpaid or rejected payment status.',
            400,
            'INVALID_PAYMENT_TRANSITION'
          );
        }

        if (body.paymentStatus === PrintingPaymentStatus.FAILED) {
          const rejectReason = (body.paymentRejectionReason || '').trim();
          if (rejectReason.length < 5) {
            throw new AppError(
              'Please provide a clear payment rejection reason (at least 5 characters).',
              400,
              'PAYMENT_REJECTION_REASON_REQUIRED'
            );
          }
          nextPaymentStatus = PrintingPaymentStatus.FAILED;
          updateData.paymentStatus = PrintingPaymentStatus.FAILED;
          updateData.paymentRejectionReason = rejectReason;
          updateData.paymentRejectedAt = new Date();
          updateData.paymentVerifiedByUserId = staffUser.userId;
          updateData.paymentVerifiedByName = staffUser.name || staffUser.email;
          const retainedRef =
            body.paymentReference !== undefined
              ? body.paymentReference?.trim() || existing.paymentReference
              : existing.paymentReference;
          historyNotes.push(
            `Payment rejected by ${staffUser.name || staffUser.email}${
              retainedRef ? ` (Ref: ${retainedRef})` : ''
            }: ${rejectReason}`
          );
        } else if (body.paymentStatus === PrintingPaymentStatus.PAID) {
          nextPaymentStatus = PrintingPaymentStatus.PAID;
          updateData.paymentStatus = PrintingPaymentStatus.PAID;
          updateData.paidAt = body.paidAt ? new Date(body.paidAt) : new Date();
          updateData.paymentVerifiedByUserId = staffUser.userId;
          updateData.paymentVerifiedByName = staffUser.name || staffUser.email;
          updateData.paymentRejectionReason = null;
          updateData.paymentRejectedAt = null;
          updateData.isPriceConfirmed = true;
          if (existing.confirmedTotal === null && body.confirmedTotal === undefined) {
            updateData.confirmedTotal = existing.estimatedTotal;
          }
          const resolvedProvider =
            body.paymentProvider !== undefined
              ? body.paymentProvider?.trim() || null
              : existing.paymentProvider;
          const resolvedRef =
            body.paymentReference !== undefined
              ? body.paymentReference?.trim() || null
              : existing.paymentReference;
          historyNotes.push(
            `Payment verified as PAID by ${staffUser.name || staffUser.email} (${
              body.paymentMethod || existing.paymentMethod
            }${resolvedProvider ? ` • ${resolvedProvider}` : ''}${
              resolvedRef ? ` • Ref: ${resolvedRef}` : ''
            })`
          );
        } else {
          nextPaymentStatus = body.paymentStatus;
          updateData.paymentStatus = body.paymentStatus;
          historyNotes.push(`Payment status updated to ${body.paymentStatus}`);
        }
      }

      // 3. Order status transition check
      const nextStatus = body.status ?? existing.status;
      if (body.status && body.status !== existing.status) {
        if (!isValidStatusTransition(existing.status, body.status)) {
          throw new AppError(
            `Invalid status transition from "${existing.status}" to "${body.status}".`,
            400,
            'INVALID_STATUS_TRANSITION'
          );
        }

        if (body.status === PrintingOrderStatus.REJECTED) {
          const reason = (body.rejectionReason ?? existing.rejectionReason ?? '').trim();
          if (reason.length < 5) {
            throw new AppError(
              'Please provide a clear rejection reason (at least 5 characters).',
              400,
              'REJECTION_REASON_REQUIRED'
            );
          }
          updateData.rejectionReason = reason;
          historyNotes.push(`Rejected: ${reason}`);
        }

        if (body.status === PrintingOrderStatus.ACCEPTED && !existing.isPriceConfirmed) {
          updateData.isPriceConfirmed = true;
          if (existing.confirmedTotal === null && body.confirmedTotal === undefined) {
            updateData.confirmedTotal = existing.estimatedTotal;
          }
        }

        if (body.status === PrintingOrderStatus.PAID) {
          if (nextPaymentStatus !== PrintingPaymentStatus.PAID) {
            nextPaymentStatus = PrintingPaymentStatus.PAID;
            updateData.paymentStatus = PrintingPaymentStatus.PAID;
            updateData.paidAt = body.paidAt ? new Date(body.paidAt) : new Date();
            updateData.paymentVerifiedByUserId = staffUser.userId;
            updateData.paymentVerifiedByName = staffUser.name || staffUser.email;
            updateData.paymentRejectionReason = null;
            updateData.paymentRejectedAt = null;
            updateData.isPriceConfirmed = true;
            if (existing.confirmedTotal === null && body.confirmedTotal === undefined) {
              updateData.confirmedTotal = existing.estimatedTotal;
            }
          }
        }

        if (body.status === PrintingOrderStatus.READY_FOR_COLLECTION) {
          updateData.readyAt = new Date();
        }

        if (body.status === PrintingOrderStatus.COMPLETED) {
          if (nextPaymentStatus !== PrintingPaymentStatus.PAID) {
            throw new AppError(
              'Please confirm payment as PAID before marking the order as Completed.',
              400,
              'PAYMENT_REQUIRED_BEFORE_COMPLETION'
            );
          }
          updateData.completedAt = new Date();
        }

        updateData.status = body.status;
      }

      if (body.rejectionReason !== undefined && body.status !== PrintingOrderStatus.REJECTED) {
        updateData.rejectionReason = body.rejectionReason?.trim() || null;
      }

      if (body.adminNotes !== undefined) {
        updateData.adminNotes = body.adminNotes?.trim() || null;
      }

      await tx.printingOrder.update({
        where: { id: existing.id },
        data: updateData,
      });

      if (
        nextStatus !== existing.status ||
        historyNotes.length > 0 ||
        (body.adminNotes && body.adminNotes !== existing.adminNotes)
      ) {
        await tx.printingOrderStatusHistory.create({
          data: {
            orderId: existing.id,
            fromStatus: existing.status,
            toStatus: nextStatus,
            note:
              historyNotes.join(' | ') ||
              (body.adminNotes ? `Staff note: ${body.adminNotes}` : `Status updated to ${nextStatus}`),
            changedByUserId: staffUser.userId,
          },
        });
      }

      return tx.printingOrder.findUniqueOrThrow({
        where: { id: existing.id },
        include: {
          customer: {
            select: { id: true, name: true, email: true, phone: true, userId: true },
          },
          user: {
            select: { id: true, name: true, email: true, role: true },
          },
          documents: { orderBy: { createdAt: 'asc' } },
          statusHistory: {
            orderBy: { createdAt: 'asc' },
            include: { changedByUser: { select: { name: true } } },
          },
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Printing order updated successfully.',
      data: formatPrintingOrder(updated),
    });
  } catch (err) {
    next(err);
  }
}
