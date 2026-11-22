
import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";

export const runtime = "nodejs";

// Mengedit customer
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();

    const {
      companyName,
      contactPerson,
      phone,
      email,
      address,
    } = body;

    if (!companyName?.trim() || !address?.trim()) {
      return NextResponse.json(
        { message: "Nama perusahaan dan alamat wajib diisi." },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.update({
      where: {
        id: Number(id),
      },
      data: {
        companyName: companyName.trim(),
        contactPerson: contactPerson?.trim() || null,
        phone: phone?.trim() || null,
        email: email?.trim() || null,
        address: address.trim(),
      },
    });

    return NextResponse.json(customer);
  } catch (error) {
    console.error("Gagal mengedit customer:", error);

    return NextResponse.json(
      { message: "Gagal mengedit customer." },
      { status: 500 }
    );
  }
}

// Menghapus customer
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    await prisma.customer.delete({
      where: {
        id: Number(id),
      },
    });

    return NextResponse.json({
      message: "Customer berhasil dihapus.",
    });
  } catch (error) {
    console.error("Gagal menghapus customer:", error);

    return NextResponse.json(
      { message: "Gagal menghapus customer.",
      },
      { status: 500 }
    );
  }
}
