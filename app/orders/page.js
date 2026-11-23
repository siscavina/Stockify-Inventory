"use client";

import { useState, useEffect } from "react";

const emptyItem = {
  productId: "",
  quantity: 1,
  prNumber: "",
  poDescription: "",
  unit: "",
  price: 0,
  discount: 0,
};

const emptyForm = {
  poNumber: "",
  poDate: "",
  customerId: "",
  items: [{ ...emptyItem }],
};

const emptyPO = {
  poNumber: "",
  poDate: "",
  customerId: "",
  customerName: "",
  vendorName: "",
  receiptSchedule: "",
  termsOfPayment: "",
  deliveryTerms: "",
  purchaser: "",
  shipTo: "",
  invoiceTo: "",
  items: [{ ...emptyItem }],
};

function formatCurrency(value) {
  return (
    "Rp" +
    Number(value || 0).toLocaleString("id-ID")
  );
}

function parseNumber(value) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return 0;
  }

  const number = String(value).replace(/[^\d]/g, "");
  return Number(number || 0);
}

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[.,]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parsePODate(value) {
  if (!value) return "";

  const match = String(value).match(
    /(\d{2})[./-](\d{2})[./-](\d{4})/
  );

  if (!match) return "";

  return `${match[3]}-${match[2]}-${match[1]}`;
}

function extractField(text, startLabel, endLabel) {
  const regex = new RegExp(
    startLabel +
      "\\s*:?\\s*([\\s\\S]*?)\\s*" +
      endLabel,
    "i"
  );

  const match = text.match(regex);

  return match ? match[1].trim() : "";
}

// Membaca informasi PO dari teks PDF
function parsePOText(text, customers, products) {
  const normalized = text
    .replace(/\s+/g, " ")
    .trim();

  const poNumber = extractField(
    normalized,
    "PO No",
    "PO Date"
  );

  const poDateText = extractField(
    normalized,
    "PO Date",
    "Unit"
  );

  const receiptText = extractField(
    normalized,
    "Receipt Schedule",
    "Terms of Payment"
  );

  const termsOfPayment = extractField(
    normalized,
    "Terms of Payment",
    "Delivery Terms"
  );

  const deliveryTerms = extractField(
    normalized,
    "Delivery Terms",
    "Purchaser"
  );

  const purchaser = extractField(
    normalized,
    "Purchaser",
    "E-mail"
  );

  const vendorBlock = extractField(
    normalized,
    "Vendor",
    "PO No"
  );

  const vendorName = vendorBlock
    .split(/(?:Telp\/Fax|Telp|HP|E-mail)/i)[0]
    .trim();

  const shipTo = extractField(
    normalized,
    "Ship To",
    "Invoice To"
  );

  const invoiceTo = extractField(
    normalized,
    "Invoice To",
    "IDENTITAS PEMBELI DALAM FAKTUR PAJAK"
  );

  const customerMatch = normalized.match(
    /IDENTITAS PEMBELI DALAM FAKTUR PAJAK\s*NAMA\s*:\s*(.*?)\s*NPWP/i
  );

  const customerName = customerMatch
    ? customerMatch[1].trim()
    : "";

  const matchedCustomer = customers.find(
    (customer) =>
      normalizeText(customer.companyName) ===
      normalizeText(customerName)
  );

  // Membaca detail barang
  const itemRegex =
    /\b(\d{3})\s+(\d{8,})\s+(.+?)\s+(\d+)\s+(PCS|PC|UNIT|KG|KGS|SET|BOX|ROLL|LTR|MTR|Pcs)\s+([\d.,]+)\s+([\d.,]+)/gi;

  const parsedItems = [];
  let match;

  while (
    (match = itemRegex.exec(normalized)) !== null
  ) {
    const description = match[3].trim();

    const matchedProduct = products.find(
      (product) =>
        normalizeText(product.name) ===
        normalizeText(description)
    );

    parsedItems.push({
      productId: matchedProduct
        ? String(matchedProduct.id)
        : "",
      quantity: Number(match[4]),
      prNumber: match[2],
      poDescription: description,
      unit: match[5].toUpperCase(),
      price: parseNumber(match[6]),
      discount: 0,
    });
  }

  return {
    poNumber: poNumber.trim(),
    poDate: parsePODate(poDateText),
    customerId: matchedCustomer
      ? String(matchedCustomer.id)
      : "",
    customerName,
    vendorName,
    receiptSchedule: parsePODate(receiptText),
    termsOfPayment,
    deliveryTerms,
    purchaser,
    shipTo,
    invoiceTo,
    items:
      parsedItems.length > 0
        ? parsedItems
        : [{ ...emptyItem }],
  };
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [readingPDF, setReadingPDF] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);

  const [extractedText, setExtractedText] = useState("");
  const [previewPO, setPreviewPO] = useState(null);
  const [pdfFileName, setPdfFileName] = useState("");
  const [pdfFilePath, setPdfFilePath] = useState("");

  const [form, setForm] = useState({
    ...emptyForm,
    items: [{ ...emptyItem }],
  });

  // ==============================
  // FETCH DATA
  // ==============================

  async function fetchData() {
    try {
      setLoading(true);
      setError("");

      const [
        ordersRes,
        customersRes,
        productsRes,
      ] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/customers"),
        fetch("/api/products"),
      ]);

      if (
        !ordersRes.ok ||
        !customersRes.ok ||
        !productsRes.ok
      ) {
        throw new Error("Gagal mengambil data.");
      }

      const [
        ordersData,
        customersData,
        productsData,
      ] = await Promise.all([
        ordersRes.json(),
        customersRes.json(),
        productsRes.json(),
      ]);

      setOrders(ordersData);
      setCustomers(customersData);
      setProducts(productsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
            // ==============================
      // MENGUBAH STATUS PESANAN
      // ==============================
      
        async function updateOrderStatus(orderId, newStatus) {
          try {
            const response = await fetch(`/api/orders/${orderId}`, {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                status: newStatus,
              }),
            });

            const data = await response.json();

            if (!response.ok) {
              setError(data.message || "Gagal mengubah status pesanan.");
              return;
            }

            await fetchData();
            setSelectedOrder(data.order);

            setSuccess(data.message || "Status pesanan berhasil diperbarui.");
            setShowSuccessPopup(true);
          } catch (error) {
            console.error("Gagal mengubah status:", error);
            setError("Terjadi kesalahan saat mengubah status.");
          }
        }

  useEffect(() => {
    fetchData();
  }, []);

  // ==============================
  // FORM MANUAL
  // ==============================

  function handleFormChange(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function handleItemChange(index, field, value) {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      ),
    }));
  }

  function addItem() {
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { ...emptyItem },
      ],
    }));
  }

  function removeItem(index) {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter(
        (_, i) => i !== index
      ),
    }));
  }

  function resetForm() {
    setForm({
      ...emptyForm,
      items: [{ ...emptyItem }],
    });
  }

  // ==============================
  // SIMPAN PESANAN MANUAL
  // ==============================

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      !form.poNumber.trim() ||
      !form.customerId ||
      form.items.length === 0
    ) {
      setError(
        "Nomor PO, customer, dan barang wajib diisi."
      );
      return;
    }

    const invalidItem = form.items.some(
      (item) =>
        !item.productId ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) <= 0
    );

    if (invalidItem) {
      setError(
        "Pastikan semua barang dan jumlah sudah benar."
      );
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          poNumber: form.poNumber,
          poDate: form.poDate,
          customerId: form.customerId,
          items: form.items.map((item) => ({
            productId: Number(item.productId),
            quantity: Number(item.quantity),
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal menyimpan pesanan."
        );
      }

      setSuccess("Pesanan berhasil ditambahkan.");

      resetForm();
      setShowForm(false);

      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // ==============================
  // MEMBACA PDF
  // ==============================

  async function handleReadPDF(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");
    setExtractedText("");
    setPreviewPO(null);

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("File harus berformat PDF.");
      e.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Ukuran file maksimal 10 MB.");
      e.target.value = "";
      return;
    }

    try {
      setReadingPDF(true);

      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        "/api/orders/parse-po",
        {
          method: "POST",
          body: formData,
        }
      );

      const responseText = await response.text();

      let data;

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          "API gagal merespons dengan benar. Periksa terminal VS Code."
        );
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal membaca PDF."
        );
      }

      const text = data.extractedText || "";

      setExtractedText(text);
      setPdfFileName(file.name);
      setPdfFilePath(data.filePath || "");

      // Ekstraksi informasi PO secara otomatis
      const parsedPO = parsePOText(
        text,
        customers,
        products
      );

      setPreviewPO(parsedPO);

      setSuccess(
        `PDF berhasil dibaca. Total halaman: ${data.totalPages}. Periksa hasil identifikasi sebelum menyimpan.`
      );

      console.log("Hasil ekstraksi PDF:", data);
      console.log("Hasil identifikasi PO:", parsedPO);
    } catch (err) {
      console.error("Error membaca PDF:", err);
      setError(err.message);
    } finally {
      setReadingPDF(false);
      e.target.value = "";
    }
  }

  // ==============================
  // EDIT PREVIEW PO
  // ==============================

  function handlePreviewChange(field, value) {
    setPreviewPO((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  function handlePreviewItemChange(
    index,
    field,
    value
  ) {
    setPreviewPO((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      ),
    }));
  }

  function addPreviewItem() {
    setPreviewPO((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { ...emptyItem },
      ],
    }));
  }

  function removePreviewItem(index) {
    setPreviewPO((prev) => ({
      ...prev,
      items: prev.items.filter(
        (_, i) => i !== index
      ),
    }));
  }

  // ==============================
  // SIMPAN HASIL PDF
  // ==============================

  async function handleSavePreview() {
    setError("");
    setSuccess("");

    if (!previewPO) return;

    if (
      !previewPO.poNumber.trim() ||
      !previewPO.customerId ||
      previewPO.items.length === 0
    ) {
      setError(
        "Nomor PO, customer, dan detail barang wajib diisi."
      );
      return;
    }

    const invalidItem = previewPO.items.some(
      (item) =>
        !item.productId ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) <= 0 ||
        !Number.isSafeInteger(Number(item.price)) ||
        Number(item.price) < 0
    );

    if (invalidItem) {
      setError(
        "Periksa kembali barang, jumlah, dan harga pada preview PO."
      );
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          poNumber: previewPO.poNumber,
          poDate: previewPO.poDate,
          customerId: previewPO.customerId,

          vendorName: previewPO.vendorName,
          receiptSchedule: previewPO.receiptSchedule,
          termsOfPayment: previewPO.termsOfPayment,
          deliveryTerms: previewPO.deliveryTerms,
          purchaser: previewPO.purchaser,
          shipTo: previewPO.shipTo,
          invoiceTo: previewPO.invoiceTo,
          poFileName: pdfFileName,
          poFilePath: pdfFilePath,

          items: previewPO.items.map((item) => ({
            productId: Number(item.productId),
            quantity: Number(item.quantity),
            price: Number(item.price),
            discount: Number(item.discount || 0),
            prNumber: item.prNumber,
            poDescription: item.poDescription,
            unit: item.unit,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal menyimpan pesanan."
        );
      }

      setSuccess(
        "Purchase Order berhasil disimpan ke Stockify."
      );

      setPreviewPO(null);
      setExtractedText("");
      setPdfFileName("");
      setPdfFilePath("");

      setShowUpload(false);

      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // ==============================
  // FORMAT
  // ==============================

  function formatDate(date) {
    if (!date) return "-";

    return new Date(date).toLocaleDateString(
      "id-ID",
      {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }
    );
  }

  function getStatusLabel(status) {
    const statuses = {
      PO_DITERIMA: "PO Diterima",
      DIPROSES: "Diproses",
      SELESAI: "Selesai",
    };

    return statuses[status] || status;
  }

  function getOrderTotal(items) {
    return items.reduce(
      (sum, item) =>
        sum +
        item.quantity *
          item.price -
        Number(item.discount || 0),
      0
    );
  }

  // ==============================
  // RINGKASAN
  // ==============================

  const totalValue = orders.reduce(
    (total, order) =>
      total + getOrderTotal(order.items),
    0
  );

  const totalItems = orders.reduce(
    (total, order) =>
      total + order.items.length,
    0
  );

  // ==============================
  // TAMPILAN
  // ==============================

  return (
    <div className="products-page">
      {/* HEADER */}
      <div className="products-header">
        <div>
          <h1>Pesanan Masuk</h1>
          <p>
            Kelola pesanan dan Purchase Order dari customer.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            className="add-button"
            onClick={() => {
              setShowUpload(!showUpload);
              setShowForm(false);
              setExtractedText("");
              setPreviewPO(null);
              setError("");
              setSuccess("");
            }}
          >
            {showUpload
              ? "Tutup Upload"
              : "📄 Upload PO PDF"}
          </button>

          <button
            type="button"
            className="add-button"
            onClick={() => {
              setShowForm(!showForm);
              setShowUpload(false);
              setError("");
              setSuccess("");
            }}
          >
            {showForm
              ? "Tutup Form"
              : "+ Tambah Pesanan"}
          </button>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <p
          style={{
            color: "red",
            marginBottom: "15px",
          }}
        >
          {error}
        </p>
      )}

      {/* SUCCESS */}
      {success && (
        <p
          style={{
            color: "green",
            marginBottom: "15px",
          }}
        >
          {success}
        </p>
      )}

      {/* ==============================
          UPLOAD PDF
      ============================== */}

      {showUpload && (
        <div
          className="product-form-card"
          style={{ marginBottom: "25px" }}
        >
          <h2>Upload Purchase Order</h2>

          <p className="table-description">
            Upload dokumen PO customer dalam format PDF.
            Sistem akan membaca isi dokumen dan mengidentifikasi
            informasi pesanan secara otomatis.
          </p>

          <div className="form-group">
            <label>Pilih File PDF</label>

            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleReadPDF}
              disabled={readingPDF}
            />
          </div>

          {readingPDF && (
            <p style={{ marginTop: "15px" }}>
              Sedang membaca dokumen PDF...
            </p>
          )}

          {/* HASIL EKSTRAKSI */}
          {extractedText && (
            <div style={{ marginTop: "25px" }}>
              <h3>Hasil Ekstraksi Teks PDF</h3>

              <p className="table-description">
                Teks berikut berhasil dibaca dari dokumen.
                Data belum disimpan sebagai pesanan.
              </p>

              <textarea
                value={extractedText}
                readOnly
                style={{
                  width: "100%",
                  minHeight: "220px",
                  padding: "15px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  fontFamily: "monospace",
                  fontSize: "13px",
                  resize: "vertical",
                  background: "#f8fafc",
                }}
              />
            </div>
          )}

          {/* ==============================
              PREVIEW DATA PO
          ============================== */}

          {previewPO && (
            <div style={{ marginTop: "30px" }}>
              <div
                style={{
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: "20px",
                  marginBottom: "20px",
                }}
              >
                <h2>Preview Data Purchase Order</h2>

                <p className="table-description">
                  Sistem telah mencoba membaca informasi
                  dari PDF. Periksa dan perbaiki data
                  sebelum menyimpannya.
                </p>
              </div>

              {/* INFORMASI UTAMA */}
              <h3 style={{ marginBottom: "15px" }}>
                Informasi PO
              </h3>

              <div className="product-form-grid">
                <div className="form-group">
                  <label>Nomor PO</label>

                  <input
                    type="text"
                    value={previewPO.poNumber}
                    onChange={(e) =>
                      handlePreviewChange(
                        "poNumber",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Tanggal PO</label>

                  <input
                    type="date"
                    value={previewPO.poDate}
                    onChange={(e) =>
                      handlePreviewChange(
                        "poDate",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Customer</label>

                  <select
                    value={previewPO.customerId}
                    onChange={(e) =>
                      handlePreviewChange(
                        "customerId",
                        e.target.value
                      )
                    }
                  >
                    <option value="">
                      Pilih Customer
                    </option>

                    {customers.map((customer) => (
                      <option
                        key={customer.id}
                        value={customer.id}
                      >
                        {customer.companyName}
                      </option>
                    ))}
                  </select>

                  {!previewPO.customerId &&
                    previewPO.customerName && (
                      <small style={{ color: "#d97706" }}>
                        Customer PDF belum cocok dengan
                        data Stockify. Silakan pilih manual.
                      </small>
                    )}
                </div>

                <div className="form-group">
                  <label>Vendor</label>

                  <input
                    type="text"
                    value={previewPO.vendorName}
                    onChange={(e) =>
                      handlePreviewChange(
                        "vendorName",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Jadwal Penerimaan</label>

                  <input
                    type="date"
                    value={previewPO.receiptSchedule}
                    onChange={(e) =>
                      handlePreviewChange(
                        "receiptSchedule",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Purchaser</label>

                  <input
                    type="text"
                    value={previewPO.purchaser}
                    onChange={(e) =>
                      handlePreviewChange(
                        "purchaser",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Terms of Payment</label>

                  <input
                    type="text"
                    value={previewPO.termsOfPayment}
                    onChange={(e) =>
                      handlePreviewChange(
                        "termsOfPayment",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Delivery Terms</label>

                  <input
                    type="text"
                    value={previewPO.deliveryTerms}
                    onChange={(e) =>
                      handlePreviewChange(
                        "deliveryTerms",
                        e.target.value
                      )
                    }
                  />
                </div>
              </div>

              {/* ALAMAT */}
              <div
                className="product-form-grid"
                style={{ marginTop: "20px" }}
              >
                <div className="form-group">
                  <label>Ship To</label>

                  <textarea
                    value={previewPO.shipTo}
                    onChange={(e) =>
                      handlePreviewChange(
                        "shipTo",
                        e.target.value
                      )
                    }
                    rows={4}
                    style={{ width: "100%" }}
                  />
                </div>

                <div className="form-group">
                  <label>Invoice To</label>

                  <textarea
                    value={previewPO.invoiceTo}
                    onChange={(e) =>
                      handlePreviewChange(
                        "invoiceTo",
                        e.target.value
                      )
                    }
                    rows={4}
                    style={{ width: "100%" }}
                  />
                </div>
              </div>

              {/* DETAIL BARANG */}
              <div style={{ marginTop: "25px" }}>
                <h3>Detail Barang dari PO</h3>

                <p className="table-description">
                  Cocokkan deskripsi barang pada PDF
                  dengan barang yang tersedia di Stockify.
                  Harga di bawah ini mengikuti harga PO.
                </p>

                {previewPO.items.map((item, index) => (
                  <div
                    key={index}
                    style={{
                      padding: "18px",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      marginTop: "15px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "15px",
                      }}
                    >
                      <strong>
                        Barang {index + 1}
                      </strong>

                      <button
                        type="button"
                        className="delete-button"
                        onClick={() =>
                          removePreviewItem(index)
                        }
                        disabled={
                          previewPO.items.length === 1
                        }
                      >
                        Hapus
                      </button>
                    </div>

                    <div className="product-form-grid">
                      <div className="form-group">
                        <label>PR Number</label>

                        <input
                          type="text"
                          value={item.prNumber || ""}
                          onChange={(e) =>
                            handlePreviewItemChange(
                              index,
                              "prNumber",
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Deskripsi Barang pada PO</label>

                        <input
                          type="text"
                          value={item.poDescription || ""}
                          onChange={(e) =>
                            handlePreviewItemChange(
                              index,
                              "poDescription",
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Barang Stockify</label>

                        <select
                          value={item.productId}
                          onChange={(e) =>
                            handlePreviewItemChange(
                              index,
                              "productId",
                              e.target.value
                            )
                          }
                        >
                          <option value="">
                            Pilih Barang
                          </option>

                          {products.map((product) => (
                            <option
                              key={product.id}
                              value={product.id}
                            >
                              {product.name}
                            </option>
                          ))}
                        </select>

                        {!item.productId && (
                          <small style={{ color: "#d97706" }}>
                            Barang belum cocok. Pilih secara manual.
                          </small>
                        )}
                      </div>

                      <div className="form-group">
                        <label>Jumlah</label>

                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) =>
                            handlePreviewItemChange(
                              index,
                              "quantity",
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Satuan</label>

                        <input
                          type="text"
                          value={item.unit || ""}
                          onChange={(e) =>
                            handlePreviewItemChange(
                              index,
                              "unit",
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Harga Satuan PO (Rp)</label>

                        <input
                          type="number"
                          min="0"
                          value={item.price}
                          onChange={(e) =>
                            handlePreviewItemChange(
                              index,
                              "price",
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Diskon (Rp)</label>

                        <input
                          type="number"
                          min="0"
                          value={item.discount}
                          onChange={(e) =>
                            handlePreviewItemChange(
                              index,
                              "discount",
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        textAlign: "right",
                        marginTop: "15px",
                      }}
                    >
                      <strong>
                        Subtotal:{" "}
                        {formatCurrency(
                          Number(item.quantity || 0) *
                            Number(item.price || 0) -
                            Number(item.discount || 0)
                        )}
                      </strong>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  className="edit-button"
                  style={{ marginTop: "15px" }}
                  onClick={addPreviewItem}
                >
                  + Tambah Barang
                </button>
              </div>

              {/* TOTAL PREVIEW */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: "25px",
                  padding: "18px",
                  background: "#f8fafc",
                  borderRadius: "8px",
                }}
              >
                <strong>Total Nilai Pesanan</strong>

                <strong>
                  {formatCurrency(
                    getOrderTotal(previewPO.items)
                  )}
                </strong>
              </div>

              {/* TOMBOL PREVIEW */}
              <div
                className="form-actions"
                style={{ marginTop: "25px" }}
              >
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => {
                    setPreviewPO(null);
                    setExtractedText("");
                    setPdfFileName("");
                    setPdfFilePath("");
                    setError("");
                  }}
                >
                  Batalkan Preview
                </button>

                <button
                  type="button"
                  className="add-button"
                  onClick={handleSavePreview}
                  disabled={saving}
                >
                  {saving
                    ? "Menyimpan..."
                    : "Simpan Pesanan ke Stockify"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==============================
          FORM MANUAL
      ============================== */}

      {showForm && (
        <div
          className="product-form-card"
          style={{ marginBottom: "25px" }}
        >
          <h2>Form Tambah Pesanan</h2>

          <p className="table-description">
            Masukkan informasi Purchase Order dari customer.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="product-form-grid">
              <div className="form-group">
                <label>Nomor PO</label>

                <input
                  type="text"
                  name="poNumber"
                  value={form.poNumber}
                  onChange={handleFormChange}
                  placeholder="Contoh: PO/001/2026"
                  required
                />
              </div>

              <div className="form-group">
                <label>Tanggal PO</label>

                <input
                  type="date"
                  name="poDate"
                  value={form.poDate}
                  onChange={handleFormChange}
                />
              </div>

              <div className="form-group">
                <label>Customer</label>

                <select
                  name="customerId"
                  value={form.customerId}
                  onChange={handleFormChange}
                  required
                >
                  <option value="">
                    Pilih Customer
                  </option>

                  {customers.map((customer) => (
                    <option
                      key={customer.id}
                      value={customer.id}
                    >
                      {customer.companyName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginTop: "25px" }}>
              <h3>Detail Barang Pesanan</h3>

              {form.items.map((item, index) => {
                const selectedProduct = products.find(
                  (product) =>
                    product.id === Number(item.productId)
                );

                return (
                  <div
                    key={index}
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "2fr 1fr 1fr auto",
                      gap: "12px",
                      alignItems: "end",
                      marginTop: "15px",
                    }}
                  >
                    <div className="form-group">
                      <label>Barang {index + 1}</label>

                      <select
                        value={item.productId}
                        onChange={(e) =>
                          handleItemChange(
                            index,
                            "productId",
                            e.target.value
                          )
                        }
                        required
                      >
                        <option value="">
                          Pilih Barang
                        </option>

                        {products.map((product) => (
                          <option
                            key={product.id}
                            value={product.id}
                          >
                            {product.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Jumlah</label>

                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) =>
                          handleItemChange(
                            index,
                            "quantity",
                            e.target.value
                          )
                        }
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Harga Satuan</label>

                      <input
                        type="text"
                        value={
                          selectedProduct
                            ? formatCurrency(
                                selectedProduct.price
                              )
                            : "-"
                        }
                        readOnly
                      />
                    </div>

                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => removeItem(index)}
                      disabled={form.items.length === 1}
                      style={{ height: "42px" }}
                    >
                      Hapus
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                className="edit-button"
                onClick={addItem}
                style={{ marginTop: "15px" }}
              >
                + Tambah Barang
              </button>
            </div>

            <div
              className="form-actions"
              style={{ marginTop: "25px" }}
            >
              <button
                type="button"
                className="cancel-button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                  setError("");
                }}
              >
                Batal
              </button>

              <button
                type="submit"
                className="add-button"
                disabled={saving}
              >
                {saving
                  ? "Menyimpan..."
                  : "Simpan Pesanan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==============================
          RINGKASAN
      ============================== */}

      <div className="product-summary">
        <div className="product-summary-card">
          <p>Total Pesanan</p>
          <h2>{orders.length}</h2>
        </div>

        <div className="product-summary-card">
          <p>Total Jenis Barang</p>
          <h2>{totalItems}</h2>
        </div>

        <div className="product-summary-card">
          <p>Total Nilai Pesanan</p>
          <h2>{formatCurrency(totalValue)}</h2>
        </div>
      </div>

      {/* ==============================
          TABEL PESANAN
      ============================== */}

      <div className="content-card">
        <h2>Daftar Pesanan</h2>

        <p className="table-description">
          Daftar Purchase Order yang diterima dari customer.
        </p>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Kode Pesanan</th>
                <th>Nomor PO</th>
                <th>Tanggal PO</th>
                <th>Customer</th>
                <th>Jenis Barang</th>
                <th>Total Pesanan</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8">
                    Memuat data pesanan...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan="8">
                    Belum ada pesanan masuk.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.orderCode}</strong>
                    </td>

                    <td>{order.poNumber}</td>

                    <td>{formatDate(order.poDate)}</td>

                    <td>
                      {order.customer.companyName}
                    </td>

                    <td>
                      {order.items.length} jenis
                    </td>

                    <td>
                      {formatCurrency(
                        getOrderTotal(order.items)
                      )}
                    </td>

                    <td>
                      <span className="status available">
                        {getStatusLabel(order.status)}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="edit-button"
                        onClick={() =>
                          setSelectedOrder(order)
                        }
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==============================
          POPUP DETAIL
      ============================== */}

      {selectedOrder && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="delete-modal"
            style={{
              width: "750px",
              maxWidth: "95%",
              textAlign: "left",
              maxHeight: "85vh",
              overflowY: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <h2>Detail Pesanan</h2>

              <button
                type="button"
                className="cancel-button"
                onClick={() => setSelectedOrder(null)}
              >
                Tutup
              </button>
            </div>

            {/* INFORMASI PESANAN */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "15px",
                marginBottom: "25px",
              }}
            >
              <div>
                <p style={{ color: "#64748b" }}>
                  Kode Pesanan
                </p>
                <strong>{selectedOrder.orderCode}</strong>
              </div>

              <div>
                <p style={{ color: "#64748b" }}>
                  Nomor PO
                </p>
                <strong>{selectedOrder.poNumber}</strong>
              </div>

              <div>
                <p style={{ color: "#64748b" }}>
                  Tanggal PO
                </p>
                <strong>
                  {formatDate(selectedOrder.poDate)}
                </strong>
              </div>

              <div>
                <p style={{ color: "#64748b" }}>
                  Customer
                </p>
                <strong>
                  {selectedOrder.customer.companyName}
                </strong>
              </div>
           
              <div>
                <p style={{ color: "#64748b" }}>
                  Status
                </p>

                <span className="status available">
                  {getStatusLabel(selectedOrder.status)}
                </span>

                {selectedOrder.status === "PO_DITERIMA" && (
                  <button
                    className="edit-button"
                    style={{ marginTop: "10px" }}
                    onClick={() =>
                      updateOrderStatus(selectedOrder.id, "DIPROSES")
                    }
                  >
                    Mulai Proses
                  </button>
                )}
              </div>

              <div>
                <p style={{ color: "#64748b" }}>
                  Vendor
                </p>
                <strong>
                  {selectedOrder.vendorName || "-"}
                </strong>
              </div>

              <div>
                <p style={{ color: "#64748b" }}>
                  Jadwal Penerimaan
                </p>
                <strong>
                  {formatDate(selectedOrder.receiptSchedule)}
                </strong>
              </div>

              <div>
                <p style={{ color: "#64748b" }}>
                  Purchaser
                </p>
                <strong>
                  {selectedOrder.purchaser || "-"}
                </strong>
              </div>

              <div>
                <p style={{ color: "#64748b" }}>
                  Terms of Payment
                </p>
                <strong>
                  {selectedOrder.termsOfPayment || "-"}
                </strong>
              </div>

              <div>
                <p style={{ color: "#64748b" }}>
                  Delivery Terms
                </p>
                <strong>
                  {selectedOrder.deliveryTerms || "-"}
                </strong>
              </div>
            </div>

            {/* ALAMAT */}
            {(selectedOrder.shipTo ||
              selectedOrder.invoiceTo) && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "15px",
                  marginBottom: "25px",
                }}
              >
                <div>
                  <p style={{ color: "#64748b" }}>
                    Ship To
                  </p>
                  <p>{selectedOrder.shipTo || "-"}</p>
                </div>

                <div>
                  <p style={{ color: "#64748b" }}>
                    Invoice To
                  </p>
                  <p>{selectedOrder.invoiceTo || "-"}</p>
                </div>
              </div>
            )}

            {/* DETAIL BARANG */}
            <h3 style={{ marginBottom: "12px" }}>
              Daftar Barang Dipesan
            </h3>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Nama Barang</th>
                    <th>Jumlah</th>
                    <th>Harga Satuan</th>
                    <th>Diskon</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>

                <tbody>
                  {selectedOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        {item.product.name}
                        {item.poDescription && (
                          <small
                            style={{
                              display: "block",
                              color: "#64748b",
                            }}
                          >
                            PO: {item.poDescription}
                          </small>
                        )}
                        {item.prNumber && (
                          <small
                            style={{
                              display: "block",
                              color: "#64748b",
                            }}
                          >
                            PR: {item.prNumber}
                          </small>
                        )}
                      </td>

                      <td>
                        {item.quantity}{" "}
                        {item.unit || item.product.unit}
                      </td>

                      <td>
                        {formatCurrency(item.price)}
                      </td>

                      <td>
                        {formatCurrency(item.discount)}
                      </td>

                      <td>
                        {formatCurrency(
                          item.quantity * item.price -
                            Number(item.discount || 0)
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* TOTAL */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: "20px",
                paddingTop: "15px",
                borderTop: "1px solid #e2e8f0",
              }}
            >
              <strong>Total Nilai Pesanan</strong>

              <strong>
                {formatCurrency(
                  getOrderTotal(selectedOrder.items)
                )}
              </strong>
            </div>

                {/* RIWAYAT PENGIRIMAN */}
                <div style={{ marginTop: "30px" }}>
                  <h3 style={{ marginBottom: "12px" }}>
                    Riwayat Pengiriman
                  </h3>

                  <p className="table-description">
                    Daftar transaksi pengiriman barang berdasarkan PO ini.
                  </p>

                  {!selectedOrder.transactions ||
                  selectedOrder.transactions.length === 0 ? (
                    <div
                      style={{
                        padding: "20px",
                        background: "#f8fafc",
                        borderRadius: "8px",
                        textAlign: "center",
                        color: "#64748b",
                      }}
                    >
                      Belum ada pengiriman untuk pesanan ini.
                    </div>
                  ) : (
                    selectedOrder.transactions.map((transaction) => (
                      <div
                        key={transaction.id}
                        style={{
                          border: "1px solid #e2e8f0",
                          borderRadius: "8px",
                          padding: "16px",
                          marginTop: "12px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: "10px",
                            marginBottom: "12px",
                          }}
                        >
                          <strong>{transaction.code}</strong>

                          <span style={{ color: "#64748b", fontSize: "13px" }}>
                            {formatDate(transaction.createdAt)}
                          </span>
                        </div>

                        <div className="table-wrapper">
                          <table>
                            <thead>
                              <tr>
                                <th>Nama Barang</th>
                                <th>Jumlah Dikirim</th>
                              </tr>
                            </thead>

                            <tbody>
                              {transaction.items.map((item) => (
                                <tr key={item.id}>
                                  <td>{item.product.name}</td>

                                  <td>
                                    {item.quantity}{" "}
                                    {item.orderItem?.unit ||
                                      item.product.unit}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {transaction.note && (
                          <p
                            style={{
                              marginTop: "12px",
                              fontSize: "13px",
                              color: "#64748b",
                            }}
                          >
                            Catatan: {transaction.note}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>

            {selectedOrder.poFileName && (
                <div
                    style={{
                    marginTop: "20px",
                    padding: "15px",
                    background: "#f8fafc",
                    borderRadius: "8px",
                    }}
                >
                    <p style={{ marginBottom: "10px" }}>
                    <strong>Dokumen Purchase Order</strong>
                    </p>

                    <p
                    style={{
                        color: "#64748b",
                        marginBottom: "12px",
                    }}
                    >
                    {selectedOrder.poFileName}
                    </p>

                    {selectedOrder.poFilePath && (
                    <a
                        href={selectedOrder.poFilePath}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="edit-button"
                        style={{
                        display: "inline-block",
                        textDecoration: "none",
                        }}
                    >
                        📄 Lihat Dokumen PO
                    </a>
                    )}
                </div>
                )}
          </div>
        </div>
      )}

      {/* POPUP BERHASIL */}
        {showSuccessPopup && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(15, 23, 42, 0.55)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              zIndex: 99999,
              padding: "20px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "380px",
                backgroundColor: "#ffffff",
                borderRadius: "16px",
                padding: "30px",
                textAlign: "center",
                boxShadow: "0 20px 60px rgba(0, 0, 0, 0.2)",
                animation: "popupFadeIn 0.2s ease",
              }}
            >
              <div
                style={{
                  width: "65px",
                  height: "65px",
                  backgroundColor: "#dcfce7",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 18px",
                  fontSize: "30px",
                }}
              >
                ✓
              </div>

              <h3
                style={{
                  fontSize: "20px",
                  fontWeight: "700",
                  color: "#0f172a",
                  marginBottom: "10px",
                }}
              >
                Berhasil!
              </h3>

              <p
                style={{
                  fontSize: "14px",
                  color: "#64748b",
                  lineHeight: "1.6",
                  marginBottom: "24px",
                }}
              >
                {success}
              </p>

              <button
                onClick={() => setShowSuccessPopup(false)}
                style={{
                  width: "100%",
                  padding: "12px",
                  backgroundColor: "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "14px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                OKE!
              </button>
            </div>
          </div>
        )}
    </div>
  );
}
