
"use client";

import { useEffect, useState } from "react";

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("SEMUA");

  // Mengambil riwayat transaksi
  async function fetchTransactions() {
    try {
      setLoading(true);

      const response = await fetch("/api/transactions", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Gagal mengambil riwayat transaksi.");
      }

      const data = await response.json();
      setTransactions(data);
      setError("");
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTransactions();
  }, []);

  // Format tanggal
  function formatDate(date) {
    return new Date(date).toLocaleString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // Filter transaksi
  const filteredTransactions = transactions.filter((transaction) => {
    if (filter === "SEMUA") return true;
    return transaction.type === filter;
  });

  // Menghitung total kuantitas setiap transaksi
  function getTotalQuantity(transaction) {
    return transaction.items.reduce(
      (total, item) => total + item.quantity,
      0
    );
  }

  const totalIncoming = transactions.filter(
    (item) => item.type === "MASUK"
  ).length;

  const totalOutgoing = transactions.filter(
    (item) => item.type === "KELUAR"
  ).length;

  return (
    <>
      <header className="topbar">
        <div>
          <h3>Riwayat Transaksi</h3>
          <p>Catatan seluruh aktivitas barang masuk dan keluar.</p>
        </div>

        <div className="admin-profile">
          <span>👤</span>
          <div>
            <strong>Administrator</strong>
            <small>Admin</small>
          </div>
        </div>
      </header>

      <section className="welcome-section">
        <div>
          <h1>Riwayat Transaksi</h1>
          <p>Pantau seluruh aktivitas persediaan barang.</p>
        </div>
      </section>

      {/* Ringkasan transaksi */}
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📋</div>
          <p>Total Transaksi</p>
          <h2>{loading ? "..." : transactions.length}</h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📥</div>
          <p>Transaksi Masuk</p>
          <h2>{loading ? "..." : totalIncoming}</h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📤</div>
          <p>Transaksi Keluar</p>
          <h2>{loading ? "..." : totalOutgoing}</h2>
        </div>
      </section>

      <section className="content-card">
        <div className="section-heading">
          <div>
            <h2>Daftar Riwayat</h2>
            <p>Seluruh transaksi yang tersimpan dalam database.</p>
          </div>

          <button
            className="add-button"
            onClick={fetchTransactions}
            type="button"
          >
            ↻ Refresh
          </button>
        </div>

        {/* Filter transaksi */}
        <div className="transaction-filter">
          <button
            className={filter === "SEMUA" ? "active" : ""}
            onClick={() => setFilter("SEMUA")}
          >
            Semua
          </button>

          <button
            className={filter === "MASUK" ? "active" : ""}
            onClick={() => setFilter("MASUK")}
          >
            Barang Masuk
          </button>

          <button
            className={filter === "KELUAR" ? "active" : ""}
            onClick={() => setFilter("KELUAR")}
          >
            Barang Keluar
          </button>
        </div>

        {error && (
          <p style={{ color: "red", marginBottom: "15px" }}>
            {error}
          </p>
        )}

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Kode Transaksi</th>
                <th>Tanggal</th>
                <th>Jenis</th>
                <th>Detail Barang</th>
                <th>Total Qty</th>
                <th>Catatan</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6">Memuat riwayat transaksi...</td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="6">
                    Belum ada riwayat transaksi.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>
                      <strong>{transaction.code}</strong>
                    </td>

                    <td>{formatDate(transaction.createdAt)}</td>

                    <td>
                      <span
                        className={
                          transaction.type === "MASUK"
                            ? "transaction-badge incoming"
                            : "transaction-badge outgoing"
                        }
                      >
                        {transaction.type === "MASUK"
                          ? "Barang Masuk"
                          : "Barang Keluar"}
                      </span>
                    </td>

                    <td>
                      <div className="transaction-items">
                        {transaction.items.map((item) => (
                          <div key={item.id}>
                            <strong>{item.product.name}</strong>
                            <small>
                              {item.quantity} {item.product.unit}
                            </small>
                          </div>
                        ))}
                      </div>
                    </td>

                    <td>
                      <strong>
                        {getTotalQuantity(transaction)}
                      </strong>
                    </td>

                    <td>{transaction.note || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
