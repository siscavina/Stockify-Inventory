
"use client";

import { useEffect, useState } from "react";

export default function OutgoingPage() {
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  async function fetchProducts() {
    try {
      const response = await fetch("/api/products");
      const data = await response.json();

      if (!response.ok) {
        throw new Error("Gagal mengambil data barang.");
      }

      setProducts(data);
    } catch (error) {
      setMessage(error.message);
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProducts();
  }, []);

  const selectedProduct = products.find(
    (product) => product.id === Number(productId)
  );

  async function handleSubmit(e) {
    e.preventDefault();

    setSubmitting(true);
    setMessage("");

    try {
      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "KELUAR",
          items: [
            {
              productId: Number(productId),
              quantity: Number(quantity),
            },
          ],
          note,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan transaksi.");
      }

      setMessage(
        `Transaksi ${result.code} berhasil disimpan. Stok barang berhasil dikurangi.`
      );
      setMessageType("success");

      setProductId("");
      setQuantity("");
      setNote("");

      await fetchProducts();
    } catch (error) {
      setMessage(error.message);
      setMessageType("error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="outgoing-page">

      <div className="outgoing-header">
        <div>
          <h1>Barang Keluar</h1>
          <p>Catat pengeluaran barang dan perbarui persediaan.</p>
        </div>
      </div>

      {message && (
        <div className={`outgoing-message ${messageType}`}>
          {message}
        </div>
      )}

      <div className="content-card outgoing-card">
        <h2>Form Barang Keluar</h2>

        <p className="table-description">
          Masukkan informasi barang yang akan dikeluarkan.
        </p>

        {loading ? (
          <p>Memuat data barang...</p>
        ) : products.length === 0 ? (
          <p>
            Belum ada data barang. Tambahkan barang terlebih dahulu
            melalui menu Data Barang.
          </p>
        ) : (
          <form onSubmit={handleSubmit}>

            <div className="outgoing-form-grid">

              <div className="form-group">
                <label>Nama Barang</label>

                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  required
                >
                  <option value="">Pilih barang</option>

                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.code} - {product.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Jumlah Barang Keluar</label>

                <input
                  type="number"
                  min="1"
                  max={selectedProduct?.stock || undefined}
                  placeholder="Masukkan jumlah"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>

              <div className="form-group outgoing-full">
                <label>Catatan</label>

                <textarea
                  rows="3"
                  placeholder="Contoh: Pengiriman barang kepada customer"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

            </div>

            {selectedProduct && (
              <div className="outgoing-stock-info">
                <span>Stok saat ini</span>
                <strong>
                  {selectedProduct.stock.toLocaleString("id-ID")}{" "}
                  {selectedProduct.unit}
                </strong>
              </div>
            )}

            {selectedProduct &&
              Number(quantity) > selectedProduct.stock &&
              Number(quantity) > 0 && (
                <p className="outgoing-warning">
                  Jumlah barang keluar melebihi stok yang tersedia!
                </p>
              )}

            <div className="outgoing-form-actions">
              <button
                type="submit"
                className="outgoing-submit-button"
                disabled={
                  submitting ||
                  !selectedProduct ||
                  !quantity ||
                  Number(quantity) <= 0 ||
                  Number(quantity) > (selectedProduct?.stock || 0)
                }
              >
                {submitting ? "Menyimpan..." : "Simpan Barang Keluar"}
              </button>
            </div>

          </form>
        )}
      </div>

    </div>
  );
}
