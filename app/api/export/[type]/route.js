
import prisma from "../../../../lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Membuat format CSV
function createCSV(headers, rows) {
  const escapeCSV = (value) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const headerRow = headers.map(escapeCSV).join(",");

  const dataRows = rows.map((row =>
    row.map(escapeCSV).join(",")
  ));

  return "\uFEFF" + [headerRow, ...dataRows].join("\r\n");
}

// Export data
export async function GET(request, { params }) {
  try {
    const { type } = await params;

    let headers = [];
    let rows = [];

    // EXPORT DATA BARANG
    if (type === "products") {
      const products = await prisma.product.findMany({
        orderBy: {
          id: "asc",
        },
      });

      headers = [
        "Kode Barang",
        "Nama Barang",
        "Kategori",
        "Stok",
        "Satuan",
        "Harga",
      ];

      rows = products.map((item) => [
        item.code,
        item.name,
        item.category,
        item.stock,
        item.unit,
        item.price,
      ]);
    }

    // EXPORT TRANSAKSI
    else if (type === "transactions") {
      const transactions = await prisma.transaction.findMany({
        orderBy: {
          createdAt: "desc",
        },
      });

      headers = [
        "Kode Transaksi",
        "Jenis Transaksi",
        "Tanggal",
        "Catatan",
      ];

      rows = transactions.map((item) => [
        item.code,
        item.type,
        item.createdAt.toISOString(),
        item.note,
      ]);
    }

    // EXPORT DETAIL TRANSAKSI
    else if (type === "details") {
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

      headers = [
        "Kode Transaksi",
        "Jenis Transaksi",
        "Tanggal",
        "Kode Barang",
        "Nama Barang",
        "Kategori",
        "Jumlah",
        "Harga Satuan",
        "Subtotal",
      ];

      rows = transactions.flatMap((transaction) =>
        transaction.items.map((item) => [
          transaction.code,
          transaction.type,
          transaction.createdAt.toISOString(),
          item.product.code,
          item.product.name,
          item.product.category,
          item.quantity,
          item.price,
          item.quantity * item.price,
        ])
      );
    }

    // JIKA TYPE TIDAK VALID
    else {
      return Response.json(
        {
          message: "Jenis export tidak ditemukan.",
        },
        {
          status: 404,
        }
      );
    }

    const csv = createCSV(headers, rows);

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="stockify-${type}.csv"`,
      },
    });
  } catch (error) {
    console.error("Gagal export data:", error);

    return Response.json(
      {
        message: "Gagal mengexport data.",
      },
      {
        status: 500,
      }
    );
  }
}
