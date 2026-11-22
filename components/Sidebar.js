
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Sidebar() {
  const pathname = usePathname();

  const menus = [
    { name: "Dashboard", icon: "▦", href: "/" },
    { name: "Data Barang", icon: "📦", href: "/products" },
    { name: "Data Customer", icon: "👥", href: "/customers" },
    { name: "Pesanan Masuk", icon: "📝", href: "/orders" },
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
          <Link
            key={menu.href}
            href={menu.href}
            className={
              pathname === menu.href
                ? "nav-link active"
                : "nav-link"
            }
          >
            <span>{menu.icon}</span>
            {menu.name}
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <p>Stockify Inventory</p>
        <small>Distributor Management System</small>
      </div>
    </aside>
  );
}
