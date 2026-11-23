
import { NextResponse } from "next/server";
import prisma from "../../../lib/prisma";

export const runtime = "nodejs";

// MENGAMBIL SELURUH RIWAYAT TRANSAKSI
export async function GET() {
  try {
    const transactions = await prisma.transaction.findMany({
      include: {
        order: true,
        items: {
          include: {
            product: true,
            orderItem: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(transactions);
  } catch (error) {
    console.error("Gagal mengambil transaksi:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data transaksi." },
      { status: 500 }
    );
  }
}

// MENYIMPAN TRANSAKSI DAN MEMPERBARUI STOK
export async function POST(request) {
  try {
    const body = await request.json();

    const { type, items, note, orderId } = body;

    if (!["MASUK", "KELUAR"].includes(type)) {
      return NextResponse.json(
        { message: "Jenis transaksi tidak valid." },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { message: "Tambahkan minimal satu barang." },
        { status: 400 }
      );
    }

    const isPOTransaction = orderId !== undefined && orderId !== null;

    if (isPOTransaction && type !== "KELUAR") {
      return NextResponse.json(
        { message: "PO hanya dapat dihubungkan dengan transaksi barang keluar." },
        { status: 400 }
      );
    }

    if (
      isPOTransaction &&
      (!Number.isInteger(Number(orderId)) || Number(orderId) <= 0)
    ) {
      return NextResponse.json(
        { message: "ID pesanan tidak valid." },
        { status: 400 }
      );
    }

    for (const item of items) {
      if (
        !Number.isInteger(Number(item.productId)) ||
        Number(item.productId) <= 0 ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) <= 0
      ) {
        return NextResponse.json(
          { message: "Data barang atau jumlah tidak valid." },
          { status: 400 }
        );
      }

      if (
        isPOTransaction &&
        (!Number.isInteger(Number(item.orderItemId)) ||
          Number(item.orderItemId) <= 0)
      ) {
        return NextResponse.json(
          { message: "Detail barang PO tidak valid." },
          { status: 400 }
        );
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      let order = null;

      // VALIDASI PO JIKA TRANSAKSI TERHUBUNG DENGAN PO
      if (isPOTransaction) {
        order = await tx.order.findUnique({
          where: {
            id: Number(orderId),
          },
          include: {
            items: {
              include: {
                product: true,
              },
            },
          },
        });

        if (!order) {
          throw new Error("Pesanan tidak ditemukan.");
        }

        if (order.status === "SELESAI") {
          throw new Error("Pesanan ini sudah selesai.");
        }

        if (order.status !== "DIPROSES") {
          throw new Error(
            "Ubah status pesanan menjadi Diproses sebelum melakukan pengiriman."
          );
        }
      }

      // MENGAMBIL DATA PRODUK
      const productIds = [
        ...new Set(items.map((item) => Number(item.productId))),
      ];

      const products = await tx.product.findMany({
        where: {
          id: {
            in: productIds,
          },
        },
      });

      if (products.length !== productIds.length) {
        throw new Error("Ada barang yang tidak ditemukan.");
      }

      const productMap = new Map(
        products.map((product) => [product.id, product])
      );

      // MENGGABUNGKAN JUMLAH BARANG
      const requestedQuantities = new Map();

      for (const item of items) {
        const productId = Number(item.productId);
        const quantity = Number(item.quantity);

        requestedQuantities.set(
          productId,
          (requestedQuantities.get(productId) || 0) + quantity
        );
      }

      // VALIDASI JUMLAH PENGIRIMAN BERDASARKAN PO
      const orderItemQuantities = new Map();

      if (isPOTransaction) {
        const orderItemMap = new Map(
          order.items.map((item) => [item.id, item])
        );

        for (const item of items) {
          const orderItemId = Number(item.orderItemId);
          const productId = Number(item.productId);
          const quantity = Number(item.quantity);

          const orderItem = orderItemMap.get(orderItemId);

          if (!orderItem) {
            throw new Error(
              "Barang yang dipilih tidak termasuk dalam PO ini."
            );
          }

          if (orderItem.productId !== productId) {
            throw new Error(
              "Produk tidak sesuai dengan detail barang PO."
            );
          }

          orderItemQuantities.set(
            orderItemId,
            (orderItemQuantities.get(orderItemId) || 0) + quantity
          );
        }

        for (const [orderItemId, quantity] of orderItemQuantities) {
          const orderItem = orderItemMap.get(orderItemId);
          const remainingQuantity =
            orderItem.quantity - orderItem.shippedQuantity;

          if (quantity > remainingQuantity) {
            throw new Error(
              `Jumlah pengiriman ${orderItem.product.name} melebihi sisa pesanan. Sisa: ${remainingQuantity}.`
            );
          }
        }
      }

      // VALIDASI STOK
      if (type === "KELUAR") {
        for (const [productId, quantity] of requestedQuantities) {
          const product = productMap.get(productId);

          if (product.stock < quantity) {
            throw new Error(
              `Stok ${product.name} tidak mencukupi. Stok tersedia: ${product.stock}.`
            );
          }
        }
      }

      // MEMBUAT KODE TRANSAKSI
      const prefix = type === "MASUK" ? "BM" : "BK";

      const previousTransactions = await tx.transaction.findMany({
        where: {
          type,
          code: {
            startsWith: `${prefix}-`,
          },
        },
        select: {
          code: true,
        },
      });

      const maxNumber = previousTransactions.reduce(
        (max, transaction) => {
          const number = Number(transaction.code.split("-")[1]);

          return Number.isInteger(number)
            ? Math.max(max, number)
            : max;
        },
        0
      );

      const code = `${prefix}-${String(maxNumber + 1).padStart(3, "0")}`;

      // MENYIMPAN TRANSAKSI
      const transaction = await tx.transaction.create({
        data: {
          code,
          type,
          note: note?.trim() || null,
          orderId: isPOTransaction ? Number(orderId) : null,
          items: {
            create: items.map((item) => {
              const product = productMap.get(Number(item.productId));

              return {
                productId: product.id,
                quantity: Number(item.quantity),
                price: product.price,
                orderItemId: isPOTransaction
                  ? Number(item.orderItemId)
                  : null,
              };
            }),
          },
        },
      });

      // MEMPERBARUI STOK BARANG
      for (const [productId, quantity] of requestedQuantities) {
        if (type === "MASUK") {
          await tx.product.update({
            where: {
              id: productId,
            },
            data: {
              stock: {
                increment: quantity,
              },
            },
          });
        } else {
          const updated = await tx.product.updateMany({
            where: {
              id: productId,
              stock: {
                gte: quantity,
              },
            },
            data: {
              stock: {
                decrement: quantity,
              },
            },
          });

          if (updated.count === 0) {
            throw new Error(
              `Stok ${productMap.get(productId).name} tidak mencukupi.`
            );
          }
        }
      }

      // MEMPERBARUI JUMLAH BARANG YANG SUDAH TERKIRIM
      if (isPOTransaction) {
        for (const [orderItemId, quantity] of orderItemQuantities) {
          await tx.orderItem.update({
            where: {
              id: orderItemId,
            },
            data: {
              shippedQuantity: {
                increment: quantity,
              },
            },
          });
        }

        // MEMERIKSA APAKAH SELURUH BARANG SUDAH TERKIRIM
        const updatedOrderItems = await tx.orderItem.findMany({
          where: {
            orderId: Number(orderId),
          },
        });

        const allItemsShipped = updatedOrderItems.every(
          (item) => item.shippedQuantity >= item.quantity
        );

        if (allItemsShipped) {
          await tx.order.update({
            where: {
              id: Number(orderId),
            },
            data: {
              status: "SELESAI",
            },
          });
        }
      }

      // MENGAMBIL DATA TRANSAKSI TERBARU
      return tx.transaction.findUnique({
        where: {
          id: transaction.id,
        },
        include: {
          order: true,
          items: {
            include: {
              product: true,
              orderItem: true,
            },
          },
        },
      });
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Gagal menyimpan transaksi:", error);

    const message = error.message || "Gagal menyimpan transaksi.";

    const statusCode =
      message === "Pesanan tidak ditemukan." ? 404 : 400;

    return NextResponse.json(
      { message },
      { status: statusCode }
    );
  }
}
