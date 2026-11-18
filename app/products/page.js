const products = [
    {
    code: "001",
    name: "Helm Safety",
    category: "Perlengkapan",
    stock: 120,
    unit: "Pcs",
    price: "Rp150.000",
    },
    {
    code: "002",
    name: "Sarung Tangan",
    category: "Perlengkapan Safety",
    stock: 8,
    unit: "Pasang",
    price: "Rp35.000",
  },
  {
    code: "003",
    name: "Sepatu Safety",
    category: "Perlengkapan Safety",
    stock: 45,
    unit: "Pasang",
    price: "Rp250.000",
  },
  {
    code: "004",
    name: "Masker Respirator",
    category: "Perlengkapan Safety",
    stock: 5,
    unit: "Pcs",
    price: "Rp85.000",
  },
];

export default function ProductsPage(){
    return(
        <div className="products-page">
            <div className="products-header">
                <div>
                    <h1>Data Barang</h1>
                    <p>Kelola informasi dan persediaan barang.</p>
                </div>

                <button className="add-button">
                    + Tambah Barang
                </button>
            </div>

            <div className="product-summary">
                <div className="product-summary-card">
                    <p>Total Stok</p>
                    <h2>
                        {products.reduce(
                            (total, product) => total + product.stock,
                            0
                        )}
                    </h2>
                </div>
            </div>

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
                            {products.map((product)=>(
                                <tr key={product.code}>
                                    <td>{product.code}</td>
                                    <td><strong>{product.name}</strong></td>
                                    <td>{product.category}</td>
                                    <td>
                                        {product.stock} {product.unit}
                                    </td>
                                    <td>{product.price}</td>
                                    <td>
                                        <span
                                        className={
                                        product.stock <= 10
                                        ? "status low.stock"
                                        : "status available"
                                        }
                                        > 
                                        {product.stock <= 10
                                        ? "Stok Menipis"
                                        : "Tersedia"}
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