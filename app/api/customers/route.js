import { NextResponse } from "next/server";
import prisma from "../../../lib/prisma";

export const runtime = "nodejs";

// Mengambil seluruh data customer
export async function GET() {
  try {
    const customers = await prisma.customer.findMany({
      orderBy: {
        id: "desc",
      },
    });

    return NextResponse.json(customers);
  } catch (error) {
    console.error("Gagal mengambil customer:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data customer." },
      { status: 500 }
    );
  }
}

// Menambahkan customer baru
export async function POST(request) {
  try {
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

    const existingCustomers = await prisma.customer.findMany({
      select: {
        code: true,
      },
    });

    const maxNumber = existingCustomers.reduce((max, customer) => {
      const number = Number(customer.code.replace("CUS-", ""));

      return Number.isInteger(number)
        ? Math.max(max, number)
        : max;
    }, 0);

    const code = `CUS-${String(maxNumber + 1).padStart(3, "0")}`;

    const customer = await prisma.customer.create({
      data: {
        code,
        companyName: companyName.trim(),
        contactPerson: contactPerson?.trim() || null,
        phone: phone?.trim() || null,
        email: email?.trim() || null,
        address: address.trim(),
      },
    });

    return NextResponse.json(customer, { status: 201 });
  } catch (error) {
    console.error("Gagal menambahkan customer:", error);

    return NextResponse.json(
      { message: "Gagal menambahkan customer." },
      { status: 500 }
    );
  }
}
