
import { NextResponse } from "next/server";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { pathToFileURL } from "url";
import path from "path";
import fs from "fs/promises";
import { randomUUID } from "crypto";

export const runtime = "nodejs";

// Tentukan lokasi PDF worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(
  path.join(
    process.cwd(),
    "node_modules",
    "pdfjs-dist",
    "legacy",
    "build",
    "pdf.worker.mjs"
  )
).href;

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    // Validasi file
    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { message: "Silakan pilih file PDF." },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { message: "Ukuran PDF maksimal 10 MB." },
        { status: 400 }
      );
    }

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        { message: "File harus berformat PDF." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    if (buffer.subarray(0, 5).toString() !== "%PDF-") {
      return NextResponse.json(
        { message: "File PDF tidak valid." },
        { status: 400 }
      );
    }

    // Ekstraksi teks PDF
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
    });

    const pdf = await loadingTask.promise;
    let extractedText = "";

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const textContent = await page.getTextContent();

      const pageText = textContent.items
        .map((item) => item.str || "")
        .join(" ");

      extractedText += pageText + "\n\n";
    }

    if (!extractedText.trim()) {
      return NextResponse.json(
        {
          message:
            "Teks tidak ditemukan. PDF mungkin berupa hasil scan atau gambar.",
        },
        { status: 422 }
      );
    }

    // Simpan PDF asli ke public/uploads/po
    const uploadDirectory = path.join(
      process.cwd(),
      "public",
      "uploads",
      "po"
    );

    await fs.mkdir(uploadDirectory, { recursive: true });

    // Gunakan nama unik agar file tidak saling menimpa
    const savedFileName = `${randomUUID()}.pdf`;
    const filePath = path.join(uploadDirectory, savedFileName);

    await fs.writeFile(filePath, buffer);

    // Alamat file yang dapat digunakan oleh aplikasi
    const fileUrl = `/uploads/po/${savedFileName}`;

    return NextResponse.json({
      message: "PDF berhasil dibaca dan disimpan.",
      fileName: file.name,
      savedFileName,
      filePath: fileUrl,
      totalPages: pdf.numPages,
      extractedText: extractedText.trim(),
    });
  } catch (error) {
    console.error("Gagal membaca atau menyimpan PDF:", error);

    return NextResponse.json(
      {
        message: "Terjadi kesalahan saat membaca atau menyimpan PDF.",
        detail: error.message,
      },
      { status: 500 }
    );
  }
}
