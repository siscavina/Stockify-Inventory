# Stockify — Inventory Management System

Stockify is a web-based inventory management application developed to help manage product information, monitor stock levels, record inventory transactions, and track purchase order (PO) shipments.

This application was developed independently as a personal project to strengthen practical skills in web application development, database management, and API integration.

## Features

### 1. Dashboard
- View an overview of inventory information.

### 2. Product Management
- Add, view, edit, and delete product data.
- Manage product codes, names, categories, prices, units, and stock quantities.

### 3. Inventory Transactions
- Record incoming stock transactions.
- Record outgoing stock transactions.
- Automatically update product stock quantities.
- Validate stock availability before processing outgoing transactions.
- View transaction history.

### 4. Purchase Order Management
- Create purchase orders manually.
- Upload PO PDF files and extract their text.
- Preview and edit extracted PO information before saving.
- Manage purchase order details and item quantities.

### 5. Shipment Tracking
- Record outgoing shipments linked to purchase orders.
- Support partial and complete shipments.
- Track shipped quantities for each PO item.
- Automatically update PO status based on shipment progress.
- View shipment history for each purchase order.

## Tech Stack

| Category | Technology |
| Framework | Next.js 16 |
| Frontend | React 19, JavaScript |
| Backend | Next.js API Routes |
| Styling | CSS |
| Database | SQLite |
| ORM | Prisma 7 |
| SQLite Adapter | better-sqlite3 |
| PDF Processing | pdf-parse, pdfjs-dist|

## Database Structure

Stockify uses SQLite with Prisma ORM to manage the following main data models:

- **Product** — Product information and inventory quantities.
- **Customer** — Customer and company information.
- **Order** — Purchase order information and status.
- **OrderItem** — Product details and shipment quantities within each purchase order.
- **Transaction** — Incoming and outgoing inventory transactions.
- **TransactionItem** — Product details associated with each transaction.

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone <https://github.com/siscavina/Stockify-Inventory>
cd taskly
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root directory and add:

```env
DATABASE_URL="file:./dev.db"
```

### 4. Set Up the Database

Run the Prisma migration command:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

Generate the Prisma Client:

```bash
npx prisma generate --config prisma7.config.ts
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to access Stockify.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build the application for production |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint checks |

## Project Information

- **Project Name:** Stockify
- **Project Type:** Personal Project
- **Development:** Individual
- **Status:** Core features implemented and tested locally