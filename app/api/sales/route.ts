import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';
import { Role } from '@prisma/client';

// GET list of sales
export async function GET(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');

    const filter: any = {};
    if (startDateParam || endDateParam) {
      filter.createdAt = {};
      if (startDateParam) {
        filter.createdAt.gte = new Date(startDateParam);
      }
      if (endDateParam) {
        filter.createdAt.lte = new Date(endDateParam);
      }
    }

    const sales = await prisma.sale.findMany({
      where: filter,
      include: {
        customer: true,
        product: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(sales);
  } catch (error: any) {
    console.error('Fetch sales error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sales', details: error.message },
      { status: 500 }
    );
  }
}

// POST create sale
export async function POST(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Restrict sales creation to ACCOUNTANT and ADMIN
    if (currentUser.role !== Role.ACCOUNTANT && currentUser.role !== Role.ADMIN) {
      return NextResponse.json(
        { error: 'Forbidden: Only Accountants or Admins can record sales' },
        { status: 403 }
      );
    }

    const { customerId, productId, quantity } = await req.json();

    if (!customerId || !productId || !quantity || quantity <= 0) {
      return NextResponse.json(
        { error: 'Customer, product, and positive quantity are required' },
        { status: 400 }
      );
    }

    // Verify customer exists
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Verify product exists and has stock
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    if (product.stock < quantity) {
      return NextResponse.json(
        { error: `Insufficient stock. Only ${product.stock} available.` },
        { status: 400 }
      );
    }

    // Calculate total price
    const total = product.price * quantity;

    // Use Prisma transaction to create sale and update stock
    const sale = await prisma.$transaction(async (tx) => {
      // 1. Deduct stock
      await tx.product.update({
        where: { id: productId },
        data: { stock: { decrement: quantity } },
      });

      // 2. Create Sale
      const newSale = await tx.sale.create({
        data: {
          customerId,
          productId,
          quantity,
          total,
          createdBy: currentUser.id,
        },
        include: {
          customer: true,
          product: true,
        },
      });

      return newSale;
    });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'CREATE_SALE_SUCCESS',
        meta: { saleId: sale.id, customerId, productId, quantity, total },
      },
    });

    return NextResponse.json(sale, { status: 201 });
  } catch (error: any) {
    console.error('Create sale error:', error);
    return NextResponse.json(
      { error: 'Failed to create sale', details: error.message },
      { status: 500 }
    );
  }
}
