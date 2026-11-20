
import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";

export const runtime = "nodejs";

// Mengedit barang
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();

    const product = await prisma.product.update({
      where: {
        id: Number(id),
      },
      data: {
        name: body.name.trim(),
        category: body.category.trim(),
        stock: Number(body.stock),
        unit: body.unit,
        price: Number(body.price),
      },
    });

    return NextResponse.json(product);
  } catch (error) {
    console.error("Gagal mengedit barang:", error);

    return NextResponse.json(
      { message: "Gagal mengedit barang." },
      { status: 500 }
    );
  }
}

// Menghapus barang
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    await prisma.product.delete({
      where: {
        id: Number(id),
      },
    });

    return NextResponse.json({
      message: "Barang berhasil dihapus.",
    });
  } catch (error) {
    console.error("Gagal menghapus barang:", error);

    return NextResponse.json(
      { message: "Gagal menghapus barang." },
      { status: 500 }
    );
  }
}
