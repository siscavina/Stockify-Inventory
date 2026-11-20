
"use client";

import { useState, useEffect } from "react";

const emptyForm = {
  name: "",
  category: "",
  stock: "",
  unit: "Pcs",
  price: "",
};

// Format angka dengan pemisah ribuan Indonesia
function formatNumber(value) {
  const numbers = String(value).replace(/\D/g, "");

  if (!numbers) return "";

  return Number(numbers).toLocaleString("id-ID");
}

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState(emptyForm);

  // State popup hapus
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function fetchProducts() {
    try {
      const response = await fetch("/api/products");

      if (!response.ok) {
        throw new Error("Gagal mengambil data barang.");
      }

      const data = await response.json();
      setProducts(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProducts();
  }, []);

  const totalStock = products.reduce(
    (total, product) => total + product.stock,
    0
  );

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "price" ? formatNumber(value) : value,
    }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  }

  function openEditForm(product) {
    setEditingId(product.id);

    setForm({
      name: product.name,
      category: product.category,
      stock: String(product.stock),
      unit: product.unit,
      price: formatNumber(product.price),
    });

    setError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const isEditing = editingId !== null;

      const url = isEditing
        ? `/api/products/${editingId}`
        : "/api/products";

      const nextCode = String(
        Math.max(0, ...products.map((p) => Number(p.code))) + 1
      ).padStart(3, "0");

      // Hilangkan titik sebelum dikirim ke database
      const cleanPrice = Number(form.price.replace(/\D/g, ""));

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(isEditing ? {} : { code: nextCode }),
          name: form.name.trim(),
          category: form.category.trim(),
          stock: Number(form.stock),
          unit: form.unit,
          price: cleanPrice,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan barang.");
      }

      await fetchProducts();
      closeForm();
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  // Membuka popup konfirmasi hapus
  function openDeleteModal(product) {
    setSelectedProduct(product);
    setShowDeleteModal(true);
  }

  // Menutup popup konfirmasi
  function closeDeleteModal() {
    setShowDeleteModal(false);
    setSelectedProduct(null);
  }

  // Menghapus barang setelah dikonfirmasi
  async function handleDelete() {
    if (!selectedProduct) return;

    setDeleting(true);
    setError("");

    try {
      const response = await fetch(
        `/api/products/${selectedProduct.id}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus barang.");
      }

      await fetchProducts();
      closeDeleteModal();
    } catch (error) {
      setError(error.message);
    } finally {
      setDeleting(false);
    }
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
          onClick={showForm ? closeForm : openAddForm}
        >
          {showForm ? "Tutup Form" : "+ Tambah Barang"}
        </button>
      </div>

      {error && (
        <p style={{ color: "red", marginBottom: "15px" }}>
          {error}
        </p>
      )}

      {/* FORM TAMBAH DAN EDIT */}
      {showForm && (
        <div className="content-card product-form-card">
          <h2>
            {editingId !== null ? "Edit Barang" : "Tambah Barang Baru"}
          </h2>

          <p className="table-description">
            {editingId !== null
              ? "Perbarui informasi barang."
              : "Masukkan informasi barang yang ingin ditambahkan."}
          </p>

          <form onSubmit={handleSubmit}>
            <div className="product-form-grid">

              <div className="form-group">
                <label>Nama Barang</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Kategori</label>
                <input
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Stok</label>
                <input
                  type="number"
                  name="stock"
                  value={form.stock}
                  onChange={handleChange}
                  min="0"
                  required
                />
              </div>

              <div className="form-group">
                <label>Satuan</label>
                <select
                  name="unit"
                  value={form.unit}
                  onChange={handleChange}
                >
                  <option value="Pcs">Pcs</option>
                  <option value="Pasang">Pasang</option>
                  <option value="Box">Box</option>
                  <option value="Unit">Unit</option>
                  <option value="Lusin">Lusin</option>
                </select>
              </div>

              <div className="form-group">
                <label>Harga Satuan (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="Contoh: 210.000"
                  required
                />
              </div>

            </div>

            <div className="form-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={closeForm}
                disabled={submitting}
              >
                Batal
              </button>

              <button
                type="submit"
                className="add-button"
                disabled={submitting}
              >
                {submitting
                  ? "Menyimpan..."
                  : editingId !== null
                    ? "Simpan Perubahan"
                    : "Simpan Barang"}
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
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7">Memuat data barang...</td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="7">Belum ada data barang.</td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id}>
                    <td>{product.code}</td>
                    <td><strong>{product.name}</strong></td>
                    <td>{product.category}</td>
                    <td>{product.stock} {product.unit}</td>
                    <td>
                      Rp{product.price.toLocaleString("id-ID")}
                    </td>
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
                    <td>
                      <div className="product-action-buttons">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() => openEditForm(product)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => openDeleteModal(product)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* POPUP KONFIRMASI HAPUS */}
      {showDeleteModal && selectedProduct && (
        <div className="modal-overlay">
          <div className="delete-modal">
            <div className="delete-modal-icon">!</div>

            <h2>Hapus Barang?</h2>

            <p>
              Apakah kamu yakin ingin menghapus
              <strong> {selectedProduct.name} </strong>
              dari daftar barang Stockify?
            </p>

            <div className="delete-modal-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={closeDeleteModal}
                disabled={deleting}
              >
                Batal
              </button>

              <button
                type="button"
                className="delete-button"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
