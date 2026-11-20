
import { NextResponse } from "next/server";
import prisma from "../../../lib/prisma";

export const runtime = "nodejs";

// Mengambil seluruh data barang
export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: { id: "asc" },
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Gagal mengambil data barang." },
      { status: 500 }
    );
  }
}

// Menyimpan barang baru
export async function POST(request) {
  try {
    const body = await request.json();

    const product = await prisma.product.create({
      data: {
        code: body.code,
        name: body.name,
        category: body.category,
        stock: Number(body.stock),
        unit: body.unit,
        price: Number(body.price),
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Gagal menyimpan barang." },
      { status: 500 }
    );
  }
}
