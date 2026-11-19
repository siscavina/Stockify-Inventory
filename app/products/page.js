
"use client";

import { useState } from "react";

const initialProducts = [
  { code: "001", name: "Helm Safety", category: "Perlengkapan", stock: 120, unit: "Pcs", price: 150000 },
  { code: "002", name: "Sarung Tangan", category: "Perlengkapan Safety", stock: 8, unit: "Pasang", price: 35000 },
  { code: "003", name: "Sepatu Safety", category: "Perlengkapan Safety", stock: 45, unit: "Pasang", price: 250000 },
  { code: "004", name: "Masker Respirator", category: "Perlengkapan Safety", stock: 5, unit: "Pcs", price: 85000 },
];

export default function ProductsPage() {
  const [products, setProducts] = useState(initialProducts);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category: "",
    stock: "",
    unit: "Pcs",
    price: "",
  });

  const totalStock = products.reduce(
    (total, product) => total + product.stock, 0
  );

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();

    const newProduct = {
      code: String(
        Math.max(...products.map((p) => Number(p.code))) + 1
      ).padStart(3, "0"),
      name: form.name.trim(),
      category: form.category.trim(),
      stock: Number(form.stock),
      unit: form.unit,
      price: Number(form.price),
    };

    setProducts((previous) => [...previous, newProduct]);
    setForm({ name: "", category: "", stock: "", unit: "Pcs", price: "" });
    setShowForm(false);
  }

  return (
    <div className="products-page">

      <div className="products-header">
        <div>
          <h1>Data Barang</h1>
          <p>Kelola informasi dan persediaan barang.</p>
        </div>

        <button
          type="button"
          className="add-button"
          onClick={() => setShowForm((previous) => !previous)}
        >
          {showForm ? "Tutup Form" : "+ Tambah Barang"}
        </button>
      </div>

      {/* FORM TAMBAH BARANG */}
      {showForm && (
        <div className="content-card product-form-card">
          <h2>Tambah Barang Baru</h2>
          <p className="table-description">
            Masukkan informasi barang yang ingin ditambahkan.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="product-form-grid">
              <div className="form-group">
                <label>Nama Barang</label>
                <input name="name" value={form.name} onChange={handleChange} required />
              </div>

              <div className="form-group">
                <label>Kategori</label>
                <input name="category" value={form.category} onChange={handleChange} required />
              </div>

              <div className="form-group">
                <label>Stok</label>
                <input type="number" name="stock" value={form.stock} onChange={handleChange} min="0" required />
              </div>

              <div className="form-group">
                <label>Satuan</label>
                <select name="unit" value={form.unit} onChange={handleChange}>
                  <option value="Pcs">Pcs</option>
                  <option value="Pasang">Pasang</option>
                  <option value="Box">Box</option>
                  <option value="Unit">Unit</option>
                  <option value="Lusin">Lusin</option>
                </select>
              </div>

              <div className="form-group">
                <label>Harga Satuan (Rp)</label>
                <input type="number" name="price" value={form.price} onChange={handleChange} min="0" required />
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="cancel-button" onClick={() => setShowForm(false)}>
                Batal
              </button>
              <button type="submit" className="add-button">
                Simpan Barang
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RINGKASAN STOK */}
      <div className="product-summary">
        <div className="product-summary-card">
          <p>Total Stok</p>
          <h2>{totalStock.toLocaleString("id-ID")}</h2>
        </div>
      </div>

      {/* TABEL BARANG */}
      <div className="content-card">
        <h2>Daftar Barang</h2>
        <p className="table-description">
          Daftar seluruh barang yang dikelola.
        </p>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Nama Barang</th>
                <th>Kategori</th>
                <th>Stok</th>
                <th>Harga</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {products.map((product) => (
                <tr key={product.code}>
                  <td>{product.code}</td>
                  <td><strong>{product.name}</strong></td>
                  <td>{product.category}</td>
                  <td>{product.stock} {product.unit}</td>
                  <td>Rp{product.price.toLocaleString("id-ID")}</td>
                  <td>
                    <span className={product.stock <= 10 ? "status low-stock" : "status available"}>
                      {product.stock <= 10 ? "Stok Menipis" : "Tersedia"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
