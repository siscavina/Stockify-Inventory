
"use client";

import { useEffect, useState } from "react";

export default function IncomingPage() {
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
          type: "MASUK",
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
        `Transaksi ${result.code} berhasil disimpan. Stok barang berhasil ditambahkan.`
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
    <div className="incoming-page">

      <div className="incoming-header">
        <div>
          <h1>Barang Masuk</h1>
          <p>Catat penerimaan barang dan tambahkan persediaan.</p>
        </div>
      </div>

      {message && (
        <div className={`incoming-message ${messageType}`}>
          {message}
        </div>
      )}

      <div className="content-card incoming-card">
        <h2>Form Barang Masuk</h2>

        <p className="table-description">
          Masukkan informasi barang yang diterima.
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

            <div className="incoming-form-grid">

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
                <label>Jumlah Barang Masuk</label>

                <input
                  type="number"
                  min="1"
                  placeholder="Masukkan jumlah"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>

              <div className="form-group incoming-full">
                <label>Catatan</label>

                <textarea
                  rows="3"
                  placeholder="Contoh: Penerimaan stok dari supplier"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

            </div>

            {selectedProduct && (
              <div className="incoming-stock-info">
                <span>Stok saat ini</span>
                <strong>
                  {selectedProduct.stock.toLocaleString("id-ID")}{" "}
                  {selectedProduct.unit}
                </strong>
              </div>
            )}

            <div className="incoming-form-actions">
              <button
                type="submit"
                className="incoming-submit-button"
                disabled={submitting}
              >
                {submitting ? "Menyimpan..." : "Simpan Barang Masuk"}
              </button>
            </div>

          </form>
        )}
      </div>

    </div>
  );
}
