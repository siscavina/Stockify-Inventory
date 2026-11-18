
export default function Sidebar({ activePage }) {
  const menus = [
    { name: "Dashboard", icon: "▦", href: "/" },
    { name: "Data Barang", icon: "📦", href: "/products" },
    { name: "Supplier", icon: "🏭", href: "/suppliers" },
    { name: "Customer", icon: "👥", href: "/customers" },
    { name: "Barang Masuk", icon: "📥", href: "/incoming" },
    { name: "Barang Keluar", icon: "📤", href: "/outgoing" },
    { name: "Riwayat Transaksi", icon: "📋", href: "/transactions" },
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-icon">S</span>
        <h2>Stockify</h2>
      </div>

      <p className="menu-label">MENU UTAMA</p>

      <nav className="navigation">
        {menus.map((menu) => (
          <a
            key={menu.href}
            href={menu.href}
            className={
              activePage === menu.href
                ? "nav-link active"
                : "nav-link"
            }
          >
            <span>{menu.icon}</span>
            {menu.name}
          </a>
        ))}
      </nav>

      <div className="sidebar-footer">
        <p>Stockify Inventory</p>
        <small>Distributor Management System</small>
      </div>
    </aside>
  );
}
