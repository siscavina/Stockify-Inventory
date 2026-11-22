
import { NextResponse } from "next/server";
import prisma from "../../../../../lib/prisma";

import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

export const runtime = "nodejs";

export async function POST(request, context) {
  try {
    const { id } = await context.params;

    // Periksa apakah pesanan tersedia
    const order = await prisma.order.findUnique({
      where: {
        id: Number(id),
      },
    });

    if (!order) {
      return NextResponse.json(
        { message: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    // Ambil file dari FormData
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { message: "Silakan pilih file PDF terlebih dahulu." },
        { status: 400 }
      );
    }

    // Validasi ukuran maksimal 10 MB
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { message: "Ukuran file maksimal 10 MB." },
        { status: 400 }
      );
    }

    // Validasi tipe file
    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        { message: "File harus berformat PDF." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Periksa tanda awal file PDF
    if (buffer.subarray(0, 5).toString() !== "%PDF-") {
      return NextResponse.json(
        { message: "File yang diunggah bukan PDF yang valid." },
        { status: 400 }
      );
    }

    // Buat folder penyimpanan jika belum tersedia
    const uploadDirectory = path.join(
      process.cwd(),
      "public",
      "uploads",
      "pos"
    );

    await fs.mkdir(uploadDirectory, { recursive: true });

    // Buat nama file unik
    const fileName = `${randomUUID()}.pdf`;

    const filePath = path.join(uploadDirectory, fileName);

    // Simpan file
    await fs.writeFile(filePath, buffer);

    // Simpan informasi file ke database
    const updatedOrder = await prisma.order.update({
      where: {
        id: Number(id),
      },
      data: {
        poFileName: file.name,
        poFilePath: `/uploads/pos/${fileName}`,
      },
    });

    return NextResponse.json({
      message: "Dokumen PO berhasil diunggah.",
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Gagal mengunggah dokumen PO:", error);

    return NextResponse.json(
      { message: "Gagal mengunggah dokumen PO." },
      { status: 500 }
    );
  }
}
