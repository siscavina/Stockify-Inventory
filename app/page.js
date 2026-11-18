
const stats = [
  { label: "Total Barang", value: "48", icon: "📦" },
  { label: "Stok Tersedia", value: "1.250", icon: "🏷️" },
  { label: "Barang Masuk", value: "86", icon: "📥" },
  { label: "Barang Keluar", value: "64", icon: "📤" },
];

const products = [
  {
    code: "BRG001",
    name: "Helm Safety",
    category: "Perlengkapan Safety",
    stock: 120,
    status: "Tersedia",
  },
  {
    code: "BRG002",
    name: "Sarung Tangan",
    category: "Perlengkapan Safety",
    stock: 8,
    status: "Stok Menipis",
  },
  {
    code: "BRG003",
    name: "Sepatu Safety",
    category: "Perlengkapan Safety",
    stock: 45,
    status: "Tersedia",
  },
  {
    code: "BRG004",
    name: "Masker Respirator",
    category: "Perlengkapan Safety",
    stock: 5,
    status: "Stok Menipis",
  },
];

export default function Home() {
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
        <span className="date-label">November 2026</span>
      </section>

      <section className="stats-grid">
        {stats.map((item) => (
          <div className="stat-card" key={item.label}>
            <div className="stat-icon">{item.icon}</div>
            <p>{item.label}</p>
            <h2>{item.value}</h2>
          </div>
        ))}
      </section>

      <section className="content-card">
        <div className="section-heading">
          <div>
            <h2>Daftar Barang</h2>
            <p>Informasi stok barang yang tersedia di gudang.</p>
          </div>
          <a href="/products" className="add-button">
            Lihat Semua Barang
          </a>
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
              {products.map((product) => (
                <tr key={product.code}>
                  <td>{product.code}</td>
                  <td><strong>{product.name}</strong></td>
                  <td>{product.category}</td>
                  <td>{product.stock} unit</td>
                  <td>
                    <span className={
                      product.stock <= 10
                        ? "status low-stock"
                        : "status available"
                    }>
                      {product.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
