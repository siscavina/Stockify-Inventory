
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Mengambil data barang dan transaksi dari database
  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const [productResponse, transactionResponse] = await Promise.all([
          fetch("/api/products", { cache: "no-store" }),
          fetch("/api/transactions", { cache: "no-store" }),
        ]);

        if (!productResponse.ok || !transactionResponse.ok) {
          throw new Error("Gagal mengambil data dashboard.");
        }

        const productData = await productResponse.json();
        const transactionData = await transactionResponse.json();

        setProducts(productData);
        setTransactions(transactionData);
        setError("");
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();

    // Memperbarui data ketika kembali ke halaman Dashboard
    function handleFocus() {
      fetchDashboardData();
    }

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  // Menghitung statistik barang
  const totalProducts = products.length;

  const totalStock = products.reduce(
    (total, product) => total + product.stock,
    0
  );

  // Menghitung total kuantitas barang masuk
  const totalIncoming = transactions
    .filter((transaction) => transaction.type === "MASUK")
    .reduce((total, transaction) => {
      return (
        total +
        transaction.items.reduce(
          (sum, item) => sum + item.quantity,
          0
        )
      );
    }, 0);

  // Menghitung total kuantitas barang keluar
  const totalOutgoing = transactions
    .filter((transaction) => transaction.type === "KELUAR")
    .reduce((total, transaction) => {
      return (
        total +
        transaction.items.reduce(
          (sum, item) => sum + item.quantity,
          0
        )
      );
    }, 0);

  // Menghitung barang dengan stok menipis
  const lowStockProducts = products.filter(
    (product) => product.stock <= 10
  );

  // Tanggal realtime
  const today = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const stats = [
    {
      label: "Total Barang",
      value: totalProducts.toLocaleString("id-ID"),
      icon: "📦",
    },
    {
      label: "Stok Tersedia",
      value: totalStock.toLocaleString("id-ID"),
      icon: "🏷️",
    },
    {
      label: "Barang Masuk",
      value: totalIncoming.toLocaleString("id-ID"),
      icon: "📥",
    },
    {
      label: "Barang Keluar",
      value: totalOutgoing.toLocaleString("id-ID"),
      icon: "📤",
    },
  ];

  return (
    <>
      <header className="topbar">
        <div>
          <h3>Dashboard</h3>
          <p>Selamat datang di Stockify!</p>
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
          <h1>Ringkasan Inventory</h1>
          <p>Pantau persediaan barang dan aktivitas gudang Anda.</p>
        </div>

        <span className="date-label">{today}</span>
      </section>

      <section className="stats-grid">
        {stats.map((item) => (
          <div className="stat-card" key={item.label}>
            <div className="stat-icon">{item.icon}</div>
            <p>{item.label}</p>
            <h2>
              {loading ? "..." : item.value}
            </h2>
          </div>
        ))}
      </section>

      {error && (
        <p style={{ color: "red", marginBottom: "15px" }}>
          {error}
        </p>
      )}

      <section className="content-card">
        <div className="section-heading">
          <div>
            <h2>Daftar Barang</h2>
            <p>Informasi stok barang yang tersedia di gudang.</p>
          </div>

          <Link href="/products" className="add-button">
            Lihat Semua Barang
          </Link>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Kode Barang</th>
                <th>Nama Barang</th>
                <th>Kategori</th>
                <th>Stok</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5">Memuat data barang...</td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="5">Belum ada data barang.</td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.code}>
                    <td>{product.code}</td>
                    <td><strong>{product.name}</strong></td>
                    <td>{product.category}</td>
                    <td>{product.stock} {product.unit}</td>
                    <td>
                      <span
                        className={
                          product.stock <= 10
                            ? "status low-stock"
                            : "status available"
                        }
                      >
                        {product.stock <= 10
                          ? "Stok Menipis"
                          : "Tersedia"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="content-card">
        <h2>Perhatikan Stok!</h2>
        <p
          className="table-description"
          style={{ marginTop: "10px", marginBottom: "25px" }}
        >
          Barang yang memiliki stok 10 atau kurang.
        </p>
        {loading ? (
          <p>Memuat data stok...</p>
        ) : lowStockProducts.length === 0 ? (
          <p>Belum ada barang dengan stok menipis.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Nama Barang</th>
                  <th>Stok Tersisa</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {lowStockProducts.map((product) => (
                  <tr key={product.code}>
                    <td><strong>{product.name}</strong></td>
                    <td>{product.stock} {product.unit}</td>
                    <td>
                      <span className="status low-stock">
                        Stok Menipis
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
