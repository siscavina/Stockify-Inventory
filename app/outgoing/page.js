
"use client";

import { useEffect, useState } from "react";

export default function OutgoingPage() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [mode, setMode] = useState("BIASA");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [poQuantities, setPoQuantities] = useState({});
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

  async function fetchOrders() {
    try {
      const response = await fetch("/api/orders");
      const data = await response.json();

      if (!response.ok) {
        throw new Error("Gagal mengambil data pesanan.");
      }

      setOrders(data);
    } catch (error) {
      console.error("Gagal mengambil data pesanan:", error);
    }
  }

  useEffect(() => {
    fetchProducts();
    fetchOrders();
  }, []);

  const selectedProduct = products.find(
    (product) => product.id === Number(productId)
  );

  const selectedOrder = orders.find(
    (order) => order.id === Number(selectedOrderId)
  );

  const availableOrders = orders.filter(
    (order) => order.status === "DIPROSES"
  );

  function handlePoQuantityChange(orderItemId, value) {
    setPoQuantities((previous) => ({
      ...previous,
      [orderItemId]: value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setSubmitting(true);
    setMessage("");

    try {
      let items = [];
      let orderId = null;

      if (mode === "BIASA") {
        items = [
          {
            productId: Number(productId),
            quantity: Number(quantity),
          },
        ];
      } else {
        if (!selectedOrder) {
          throw new Error("Pilih PO terlebih dahulu.");
        }

        orderId = selectedOrder.id;

        items = selectedOrder.items
          .filter((item) => Number(poQuantities[item.id]) > 0)
          .map((item) => ({
            productId: item.productId,
            orderItemId: item.id,
            quantity: Number(poQuantities[item.id]),
          }));

        if (items.length === 0) {
          throw new Error(
            "Masukkan jumlah barang yang akan dikirim."
          );
        }
      }

      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "KELUAR",
          items,
          orderId,
          note,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal menyimpan transaksi."
        );
      }

      setMessage(
        mode === "PO"
          ? `Transaksi ${result.code} berhasil disimpan. Pengiriman PO berhasil dicatat dan stok diperbarui.`
          : `Transaksi ${result.code} berhasil disimpan. Stok barang berhasil dikurangi.`
      );

      setMessageType("success");

      setProductId("");
      setQuantity("");
      setNote("");
      setPoQuantities({});

      await fetchProducts();
      await fetchOrders();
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

        <p
          className="table-description"
          style={{ marginTop: "10px", marginBottom: "25px" }}
        >
          Pilih jenis transaksi barang keluar yang ingin dicatat.
        </p>

        <div
          className="form-group"
          style={{ marginTop: "10px", marginBottom: "25px" }}
        >
          <label>Jenis Pengeluaran</label>

          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setMessage("");
              setPoQuantities({});
            }}
          >
            <option value="BIASA">Barang Keluar Biasa</option>
            <option value="PO">Pengiriman Berdasarkan PO</option>
          </select>
        </div>

        {loading ? (
          <p>Memuat data barang...</p>
        ) : products.length === 0 ? (
          <p>
            Belum ada data barang. Tambahkan barang terlebih dahulu
            melalui menu Data Barang.
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            {mode === "BIASA" ? (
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

                {selectedProduct && (
                  <div className="outgoing-stock-info outgoing-full">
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
                    <p className="outgoing-warning outgoing-full">
                      Jumlah barang keluar melebihi stok yang tersedia!
                    </p>
                  )}
              </div>
            ) : (
              <>
                <div className="form-group">
                  <label>Pilih Pesanan / PO</label>

                  <select
                    value={selectedOrderId}
                    onChange={(e) => {
                      setSelectedOrderId(e.target.value);
                      setPoQuantities({});
                    }}
                    required
                  >
                    <option value="">Pilih PO yang akan dikirim</option>

                    {availableOrders.map((order) => (
                      <option key={order.id} value={order.id}>
                        {order.orderCode} - {order.poNumber} -{" "}
                        {order.customer.companyName}
                      </option>
                    ))}
                  </select>

                  {availableOrders.length === 0 && (
                    <p className="table-description">
                      Belum ada PO dengan status Diproses.
                    </p>
                  )}
                </div>

                {selectedOrder && (
                  <div style={{ marginTop: "20px" }}>
                    <h3>Detail Pengiriman PO</h3>

                    <p className="table-description">
                      {selectedOrder.orderCode} | PO:{" "}
                      {selectedOrder.poNumber} |{" "}
                      {selectedOrder.customer.companyName}
                    </p>

                    {selectedOrder.items.map((item) => {
                      const remaining =
                        item.quantity - item.shippedQuantity;

                      const stock = item.product.stock;

                      const maxQuantity = Math.min(
                        remaining,
                        stock
                      );

                      return (
                        <div
                          key={item.id}
                          className="content-card"
                          style={{
                            marginTop: "12px",
                            padding: "16px",
                          }}
                        >
                          <h4>{item.product.name}</h4>

                          <p className="table-description">
                            Kode: {item.product.code}
                          </p>

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fit, minmax(120px, 1fr))",
                              gap: "12px",
                              margin: "15px 0",
                            }}
                          >
                            <div>
                              <small>Total Pesanan</small>
                              <strong style={{ display: "block" }}>
                                {item.quantity} {item.unit || item.product.unit}
                              </strong>
                            </div>

                            <div>
                              <small>Sudah Terkirim</small>
                              <strong style={{ display: "block" }}>
                                {item.shippedQuantity}
                              </strong>
                            </div>

                            <div>
                              <small>Sisa Pesanan</small>
                              <strong style={{ display: "block" }}>
                                {remaining}
                              </strong>
                            </div>

                            <div>
                              <small>Stok Tersedia</small>
                              <strong style={{ display: "block" }}>
                                {stock}
                              </strong>
                            </div>
                          </div>

                          {remaining > 0 ? (
                            <div className="form-group">
                              <label>
                                Jumlah yang Akan Dikirim
                              </label>

                              <input
                                type="number"
                                min="0"
                                max={maxQuantity}
                                placeholder="Masukkan jumlah"
                                value={poQuantities[item.id] ?? ""}
                                onChange={(e) =>
                                  handlePoQuantityChange(
                                    item.id,
                                    e.target.value
                                  )
                                }
                              />

                              {maxQuantity === 0 && (
                                <p className="outgoing-warning">
                                  Stok tidak tersedia untuk pengiriman barang ini.
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="table-description">
                              Seluruh barang ini sudah terkirim.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            <div className="form-group" style={{ marginTop: "20px" }}>
              <label>Catatan</label>

              <textarea
                rows="3"
                placeholder="Contoh: Pengiriman barang kepada customer"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="outgoing-form-actions">
              <button
                type="submit"
                className="outgoing-submit-button"
                disabled={
                  submitting ||
                  (mode === "BIASA" &&
                    (!selectedProduct ||
                      !quantity ||
                      Number(quantity) <= 0 ||
                      Number(quantity) > selectedProduct.stock)) ||
                  (mode === "PO" &&
                    (!selectedOrder ||
                      !selectedOrder.items.some(
                        (item) =>
                          Number(poQuantities[item.id]) > 0
                      )))
                }
              >
                {submitting
                  ? "Menyimpan..."
                  : mode === "PO"
                    ? "Simpan Pengiriman PO"
                    : "Simpan Barang Keluar"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
