
import { NextResponse } from "next/server";
import prisma from "../../../lib/prisma";

export const runtime = "nodejs";

// MEMBACA SEMUA DATA PESANAN
export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      include: {
  customer: true,

  items: {
    include: {
      product: true,
    },
  },

  // RIWAYAT PENGIRIMAN PO
  transactions: {
    orderBy: {
      createdAt: "desc",
    },
          include: {
            items: {
              include: {
                product: true,
                orderItem: true,
              },
            },
          },
        },
      },
      orderBy: {
        id: "desc",
      },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error("Gagal mengambil data pesanan:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data pesanan." },
      { status: 500 }
    );
  }
}

// MENAMBAHKAN PESANAN BARU
export async function POST(request) {
  try {
    const body = await request.json();

    const {
      poNumber,
      poDate,
      customerId,
      items,
      vendorName,
      receiptSchedule,
      termsOfPayment,
      deliveryTerms,
      purchaser,
      shipTo,
      invoiceTo,
      poFileName,
      poFilePath,
    } = body;

    // VALIDASI DATA UTAMA
    if (
      !poNumber?.trim() ||
      !customerId ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        {
          message:
            "Nomor PO, customer, dan detail barang wajib diisi.",
        },
        { status: 400 }
      );
    }

    // VALIDASI TANGGAL
    function parseDate(value) {
      if (!value) return null;

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        throw new Error("Format tanggal PO tidak valid.");
      }

      return date;
    }

    const parsedPoDate = parseDate(poDate);
    const parsedReceiptSchedule = parseDate(receiptSchedule);

    // VALIDASI CUSTOMER
    const customer = await prisma.customer.findUnique({
      where: {
        id: Number(customerId),
      },
    });

    if (!customer) {
      return NextResponse.json(
        { message: "Customer tidak ditemukan." },
        { status: 404 }
      );
    }

    // VALIDASI DAN PERSIAPAN DETAIL BARANG
    const orderItems = [];

    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(productId) ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        return NextResponse.json(
          {
            message:
              "Data barang atau jumlah pesanan tidak valid.",
          },
          { status: 400 }
        );
      }

      const product = await prisma.product.findUnique({
        where: {
          id: productId,
        },
      });

      if (!product) {
        return NextResponse.json(
          { message: "Salah satu barang tidak ditemukan." },
          { status: 404 }
        );
      }

      // Jika harga dikirim dari preview PDF, gunakan harga PO.
      // Jika tidak, gunakan harga master produk (input manual).
      const price =
        item.price !== undefined &&
        item.price !== null &&
        item.price !== ""
          ? Number(item.price)
          : product.price;

      const discount =
        item.discount !== undefined &&
        item.discount !== null &&
        item.discount !== ""
          ? Number(item.discount)
          : 0;

      if (
        !Number.isSafeInteger(price) ||
        price < 0 ||
        !Number.isSafeInteger(discount) ||
        discount < 0
      ) {
        return NextResponse.json(
          {
            message:
              "Harga atau diskon barang tidak valid.",
          },
          { status: 400 }
        );
      }

      orderItems.push({
        productId: product.id,
        quantity,
        price,
        prNumber: item.prNumber || null,
        poDescription: item.poDescription || null,
        unit: item.unit || product.unit,
        discount,
      });
    }

    // SIMPAN PESANAN DENGAN TRANSACTION
    const order = await prisma.$transaction(async (tx) => {
      // Membuat kode pesanan otomatis
      const existingOrders = await tx.order.findMany({
        select: {
          orderCode: true,
        },
      });

      const maxNumber = existingOrders.reduce(
        (max, order) => {
          const number = Number(
            order.orderCode.replace("ORD-", "")
          );

          return Number.isInteger(number)
            ? Math.max(max, number)
            : max;
        },
        0
      );

      const orderCode = `ORD-${String(
        maxNumber + 1
      ).padStart(3, "0")}`;

      return await tx.order.create({
        data: {
          orderCode,
          poNumber: poNumber.trim(),
          poDate: parsedPoDate,
          customerId: Number(customerId),

          // INFORMASI TAMBAHAN PO
          vendorName: vendorName || null,
          receiptSchedule: parsedReceiptSchedule,
          termsOfPayment: termsOfPayment || null,
          deliveryTerms: deliveryTerms || null,
          purchaser: purchaser || null,
          shipTo: shipTo || null,
          invoiceTo: invoiceTo || null,

          // INFORMASI FILE
          poFileName: poFileName || null,
          poFilePath: poFilePath || null,

          status: "PO_DITERIMA",

          // DETAIL BARANG
          items: {
            create: orderItems,
          },
        },
        include: {
          customer: true,
          items: {
            include: {
              product: true,
            },
          },
        },
      });
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error("Gagal menambahkan pesanan:", error);

    return NextResponse.json(
      {
        message:
          error.message || "Gagal menyimpan pesanan.",
      },
      { status: 500 }
    );
  }
}
