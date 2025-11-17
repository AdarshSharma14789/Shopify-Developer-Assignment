# Shopify Product Importer

A simple Node.js script that reads products from an Excel file and imports them into your Shopify store.

## 📋 What This Does

- Reads product data from an Excel file (`products.xlsx`)
- For each product:
  - **Creates** a new product if it doesn't exist
  - **Updates** the product if it already exists (matches by title)
- Supports:
  - Basic fields: title, description, product type, vendor, tags
  - Pricing and SKU
  - Inventory quantity
  - Product images (optional)

---

## 🚀 Setup Instructions

### Step 1: Get Your Shopify Access Token

1. Go to your Shopify Admin
2. Click **Settings** → **Apps and sales channels**
3. Click **Develop apps**
4. Click **Create an app**
5. Give it a name (e.g., "Product Importer")
6. Go to **Configuration** tab
7. Under **Admin API access scopes**, enable:
   - `write_products`
   - `read_products`
8. Click **Save**
9. Go to **API credentials** tab
10. Click **Install app**
11. Copy the **Admin API access token** (you'll need this!)

### Step 2: Install Node.js

If you don't have Node.js installed:
- Download from: https://nodejs.org/
- Choose the LTS version
- Install it

### Step 3: Set Up the Project

1. Create a new folder for your project
2. Save these 3 files in that folder:
   - `import.js`
   - `package.json`
   - `products.xlsx`

3. Open Terminal (Mac) or Command Prompt (Windows)

4. Navigate to your project folder:
   ```bash
   cd path/to/your/folder
   ```

5. Install the required packages:
   ```bash
   npm install
   ```

### Step 4: Configure the Script

Open `import.js` and fill in your details at the top:

```javascript
const SHOP_NAME = 'your-shop-name';  // e.g., 'my-awesome-store'
const ACCESS_TOKEN = 'shpat_xxxxx';   // Your token from Step 1
```

### Step 5: Prepare Your Excel File

Your Excel file (`products.xlsx`) should have these columns:

| Column Name  | Required | Description                        | Example                    |
|--------------|----------|------------------------------------|----------------------------|
| title        | ✅ Yes   | Product name                       | "Blue Cotton T-Shirt"      |
| description  | ❌ No    | Product description (HTML ok)      | "Soft and comfortable"     |
| productType  | ❌ No    | Category/type                      | "Apparel"                  |
| vendor       | ❌ No    | Brand/manufacturer                 | "Nike"                     |
| tags         | ❌ No    | Tags separated by commas           | "summer, cotton, casual"   |
| price        | ✅ Yes   | Price (numbers only)               | 29.99                      |
| sku          | ❌ No    | SKU code                           | "SHIRT-BLU-001"            |
| inventory    | ❌ No    | Available quantity                 | 100                        |
| imageUrl     | ❌ No    | Full URL to product image          | "https://example.com/img.jpg" |

**Sample Excel File Structure:**

See the included `products.xlsx` file for an example.

### Step 6: Run the Import

In Terminal/Command Prompt, run:

```bash
npm start
```

You'll see output like:
```
🚀 Starting Shopify Product Import...
📖 Reading Excel file: products.xlsx
✅ Found 5 products in Excel file

Processing: Blue Cotton T-Shirt
  + Creating new product...
  ✅ Created!

Processing: Red Cotton T-Shirt
  ↻ Updating existing product...
  ✅ Updated!

═══════════════════════════════════
📊 IMPORT SUMMARY
═══════════════════════════════════
✅ Created: 3
↻ Updated: 2
❌ Failed: 0
📦 Total: 5
═══════════════════════════════════
```

---

## ❓ How It Works

### 1. **Reading Excel**
```javascript
const products = readExcelFile('products.xlsx');
```
- Opens the Excel file
- Converts rows to JavaScript objects
- Each row becomes a product

### 2. **Checking If Product Exists**
```javascript
const existingProductId = await findProductByTitle(row.title);
```
- Searches Shopify for a product with the same title
- Returns the product ID if found, or `null` if not

### 3. **Creating New Products**
```javascript
await createProduct(productData);
```
- Uses Shopify's `productCreate` GraphQL mutation
- Creates the product with all provided fields
- Creates one default variant with pricing and inventory

### 4. **Updating Existing Products**
```javascript
await updateProduct(existingProductId, productData);
```
- Uses Shopify's `productUpdate` GraphQL mutation
- Updates the product fields
- (Note: doesn't update variants in this simple version)

---

## 🔧 Troubleshooting

### Error: "GraphQL query failed"
- Check your access token is correct
- Make sure your shop name is correct (without `.myshopify.com`)
- Verify your app has the right permissions

### Error: "Cannot find module"
- Run `npm install` again
- Make sure you're in the correct folder

### Products Not Appearing
- Check your Shopify Admin → Products
- Look for any error messages in the console
- Verify your Excel file has the correct column names

### Rate Limit Issues
- The script includes a 500ms delay between products
- If importing many products, you might need to increase this delay

---

## 📝 Notes

- **Product Matching**: Products are matched by **title**. If you change a product's title, it will create a duplicate.
- **Variants**: This simple version creates one variant per product. For multiple variants, you'd need to enhance the script.
- **Images**: Images must be publicly accessible URLs. The script doesn't upload local image files.
- **Inventory Location**: Uses the default location. For multiple locations, you'd need to modify the script.

---

## 🎯 What's Next?

Want to add more features? Here are some ideas:

1. **Multiple Variants**: Add columns for size, color, etc.
2. **Metafields**: Add custom fields specific to your store
3. **Better Error Handling**: Retry failed products automatically
4. **Progress Bar**: Show progress during import
5. **CSV Support**: Read from CSV files instead of Excel

---

## 📚 Resources

- [Shopify Admin API Documentation](https://shopify.dev/api/admin)
- [Shopify GraphQL Reference](https://shopify.dev/api/admin-graphql)
- [Node.js Documentation](https://nodejs.org/docs/)

---

## 💡 Tips

1. **Test First**: Try with 1-2 products before importing hundreds
2. **Backup**: Export your existing products before running updates
3. **Excel Format**: Save your file as `.xlsx` (not `.xls` or `.csv`)
4. **UTF-8**: Make sure your Excel file uses UTF-8 encoding for special characters

---

Need help? Check the error messages carefully - they usually tell you what's wrong!