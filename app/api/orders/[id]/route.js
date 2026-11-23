
import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";

export const runtime = "nodejs";

// MENGUBAH STATUS PESANAN
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const orderId = Number(id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { message: "ID pesanan tidak valid." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { status } = body;

    // Status yang boleh diubah secara manual
    const allowedStatuses = ["PO_DITERIMA", "DIPROSES"];

    if (!allowedStatuses.includes(status)) {
      return NextResponse.json(
        {
          message:
            "Status tidak valid. Status Selesai ditentukan otomatis oleh sistem.",
        },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          items: true,
        },
      });

      if (!order) {
        throw new Error("Pesanan tidak ditemukan.");
      }

      if (order.status === "SELESAI") {
        throw new Error(
          "Pesanan yang sudah selesai tidak dapat diubah statusnya."
        );
      }

      // Pesanan yang sudah memiliki pengiriman tidak boleh
      // dikembalikan ke status PO_DITERIMA
      const hasShipment = order.items.some(
        (item) => item.shippedQuantity > 0
      );

      if (status === "PO_DITERIMA" && hasShipment) {
        throw new Error(
          "Pesanan sudah memiliki pengiriman dan tidak dapat dikembalikan ke status PO Diterima."
        );
      }

      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: { status },
        include: {
          customer: true,
          items: {
            include: {
              product: true,
            },
          },
        },
      });

      return updatedOrder;
    });

    return NextResponse.json({
      message: "Status pesanan berhasil diperbarui.",
      order: result,
    });
  } catch (error) {
    console.error("Gagal mengubah status pesanan:", error);

    const message = error.message || "Gagal mengubah status pesanan.";

    const statusCode =
      message === "Pesanan tidak ditemukan." ? 404 :
      message.includes("tidak dapat") ? 400 :
      500;

    return NextResponse.json(
      { message },
      { status: statusCode }
    );
  }
}
