
import { NextResponse } from "next/server";
import prisma from "../../../lib/prisma";

export const runtime = "nodejs";

// Mengambil seluruh riwayat transaksi
export async function GET() {
  try {
    const transactions = await prisma.transaction.findMany({
      include: {
        items: {
          include: {
            product: true,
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

// Menyimpan transaksi dan memperbarui stok
export async function POST(request) {
  try {
    const body = await request.json();

    const { type, items, note } = body;

    // Validasi jenis transaksi
    if (!["MASUK", "KELUAR"].includes(type)) {
      return NextResponse.json(
        { message: "Jenis transaksi tidak valid." },
        { status: 400 }
      );
    }

    // Validasi daftar barang
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { message: "Tambahkan minimal satu barang." },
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
    }

    const result = await prisma.$transaction(async (tx) => {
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

      // Menggabungkan jumlah jika barang yang sama dipilih lebih dari sekali
      const requestedQuantities = new Map();

      for (const item of items) {
        const productId = Number(item.productId);
        const quantity = Number(item.quantity);

        requestedQuantities.set(
          productId,
          (requestedQuantities.get(productId) || 0) + quantity
        );
      }

      // Validasi stok transaksi keluar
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

      // Membuat kode transaksi BM atau BK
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

      const maxNumber = previousTransactions.reduce((max, transaction) => {
        const number = Number(transaction.code.split("-")[1]);

        return Number.isInteger(number)
          ? Math.max(max, number)
          : max;
      }, 0);

      const code = `${prefix}-${String(maxNumber + 1).padStart(3, "0")}`;

      // Menyimpan transaksi dan detail barang
      const transaction = await tx.transaction.create({
        data: {
          code,
          type,
          note: note?.trim() || null,
          items: {
            create: items.map((item) => {
              const product = productMap.get(Number(item.productId));

              return {
                productId: product.id,
                quantity: Number(item.quantity),
                price: product.price,
              };
            }),
          },
        },
      });

      // Memperbarui stok barang
      for (const [productId, quantity] of requestedQuantities) {
        if (type === "MASUK") {
          await tx.product.update({
            where: { id: productId },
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

      // Mengambil transaksi yang sudah tersimpan
      return tx.transaction.findUnique({
        where: {
          id: transaction.id,
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      });
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Gagal menyimpan transaksi:", error);

    return NextResponse.json(
      { message: error.message || "Gagal menyimpan transaksi." },
      { status: 500 }
    );
  }
}
