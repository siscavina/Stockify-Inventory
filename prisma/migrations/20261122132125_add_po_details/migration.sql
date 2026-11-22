-- AlterTable
ALTER TABLE "Order" ADD COLUMN "deliveryTerms" TEXT;
ALTER TABLE "Order" ADD COLUMN "invoiceTo" TEXT;
ALTER TABLE "Order" ADD COLUMN "purchaser" TEXT;
ALTER TABLE "Order" ADD COLUMN "receiptSchedule" DATETIME;
ALTER TABLE "Order" ADD COLUMN "shipTo" TEXT;
ALTER TABLE "Order" ADD COLUMN "termsOfPayment" TEXT;
ALTER TABLE "Order" ADD COLUMN "vendorName" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_OrderItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "orderId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,
    "prNumber" TEXT,
    "poDescription" TEXT,
    "unit" TEXT,
    "discount" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_OrderItem" ("id", "orderId", "price", "productId", "quantity") SELECT "id", "orderId", "price", "productId", "quantity" FROM "OrderItem";
DROP TABLE "OrderItem";
ALTER TABLE "new_OrderItem" RENAME TO "OrderItem";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
