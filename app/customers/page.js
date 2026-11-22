"use client";

import { useState, useEffect } from "react";

const emptyForm = {
  companyName: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState(emptyForm);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function fetchCustomers() {
    try {
      const response = await fetch("/api/customers");

      if (!response.ok) {
        throw new Error("Gagal mengambil data customer.");
      }

      const data = await response.json();
      setCustomers(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCustomers();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  }

  function openEditForm(customer) {
    setEditingId(customer.id);

    setForm({
      companyName: customer.companyName,
      contactPerson: customer.contactPerson || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address,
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
        ? `/api/customers/${editingId}`
        : "/api/customers";

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          companyName: form.companyName.trim(),
          contactPerson: form.contactPerson.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan customer.");
      }

      await fetchCustomers();
      closeForm();
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  function openDeleteModal(customer) {
    setSelectedCustomer(customer);
    setShowDeleteModal(true);
  }

  function closeDeleteModal() {
    setShowDeleteModal(false);
    setSelectedCustomer(null);
  }

  async function handleDelete() {
    if (!selectedCustomer) return;

    setDeleting(true);
    setError("");

    try {
      const response = await fetch(
        `/api/customers/${selectedCustomer.id}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus customer.");
      }

      await fetchCustomers();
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
          <h1>Data Customer</h1>
          <p>Kelola informasi pelanggan perusahaan.</p>
        </div>

        <button
          type="button"
          className="add-button"
          onClick={showForm ? closeForm : openAddForm}
        >
          {showForm ? "Tutup Form" : "+ Tambah Customer"}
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
            {editingId !== null ? "Edit Customer" : "Tambah Customer Baru"}
          </h2>

          <p className="table-description">
            {editingId !== null
              ? "Perbarui informasi customer."
              : "Masukkan informasi customer yang ingin ditambahkan."}
          </p>

          <form onSubmit={handleSubmit}>
            <div className="product-form-grid">

              <div className="form-group">
                <label>Nama Perusahaan</label>
                <input
                  name="companyName"
                  value={form.companyName}
                  onChange={handleChange}
                  placeholder="Contoh: PT Maju Jaya"
                  required
                />
              </div>

              <div className="form-group">
                <label>Contact Person</label>
                <input
                  name="contactPerson"
                  value={form.contactPerson}
                  onChange={handleChange}
                  placeholder="Nama kontak perusahaan"
                />
              </div>

              <div className="form-group">
                <label>Nomor Telepon</label>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Contoh: 081234567890"
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="customer@email.com"
                />
              </div>

              <div className="form-group">
                <label>Alamat Perusahaan</label>
                <input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Alamat lengkap perusahaan"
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
                    : "Simpan Customer"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RINGKASAN CUSTOMER */}
      <div className="product-summary">
        <div className="product-summary-card">
          <p>Total Customer</p>
          <h2>{customers.length}</h2>
        </div>
      </div>

      {/* TABEL CUSTOMER */}
      <div className="content-card">
        <h2>Daftar Customer</h2>

        <p className="table-description">
          Daftar seluruh pelanggan yang dikelola.
        </p>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Nama Perusahaan</th>
                <th>Contact Person</th>
                <th>Telepon</th>
                <th>Email</th>
                <th>Alamat</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7">Memuat data customer...</td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan="7">Belum ada data customer.</td>
                </tr>
              ) : (
                customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>{customer.code}</td>
                    <td><strong>{customer.companyName}</strong></td>
                    <td>{customer.contactPerson || "-"}</td>
                    <td>{customer.phone || "-"}</td>
                    <td>{customer.email || "-"}</td>
                    <td>{customer.address}</td>
                    <td>
                      <div className="product-action-buttons">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() => openEditForm(customer)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => openDeleteModal(customer)}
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
      {showDeleteModal && selectedCustomer && (
        <div className="modal-overlay">
          <div className="delete-modal">
            <div className="delete-modal-icon">!</div>

            <h2>Hapus Customer?</h2>

            <p>
              Apakah kamu yakin ingin menghapus
              <strong> {selectedCustomer.companyName} </strong>
              dari daftar customer Stockify?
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