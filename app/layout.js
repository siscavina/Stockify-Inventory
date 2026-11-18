
import "./globals.css";
import Sidebar from "../components/Sidebar";

export const metadata = {
  title: "Stockify - Inventory Management",
  description: "Sistem Manajemen Inventory Distributor",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <div className="dashboard">
          <Sidebar />
          <main className="main-content">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
