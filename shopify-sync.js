#!/usr/bin/env node

const XLSX = require('xlsx');
const fetch = require('node-fetch');
require('dotenv').config();

const SHOP = process.env.SHOPIFY_SHOP_NAME;
const TOKEN = process.env.SHOPIFY_ACCESS_TOKEN;
const API = process.env.SHOPIFY_API_VERSION || "2024-10";
const DELAY = Number(process.env.RATE_LIMIT_DELAY_MS || 500);

if (!SHOP || !TOKEN) {
  console.error("Missing SHOPIFY_SHOP_NAME or SHOPIFY_ACCESS_TOKEN");
  process.exit(1);
}

const GQL = `https://${SHOP}.myshopify.com/admin/api/${API}/graphql.json`;
const REST = `https://${SHOP}.myshopify.com/admin/api/${API}`;

//graphql queries//

const Q_PRODUCT_BY_HANDLE = `
query($handle: String!) {
  productByHandle(handle: $handle) {
    id
    handle
    variants(first: 1) {
      edges { node { id price sku } }
    }
  }
}`;

const M_CREATE_PRODUCT = `
mutation($input: ProductInput!) {
  productCreate(input: $input) {
    product { id handle }
    userErrors { message }
  }
}`;

const M_UPDATE_PRODUCT = `
mutation($input: ProductInput!) {
  productUpdate(input: $input) {
    product { id handle }
    userErrors { message }
  }
}`;

const M_CREATE_MEDIA = `
mutation($media: [CreateMediaInput!]!, $productId: ID!) {
  productCreateMedia(media: $media, productId: $productId) {
    mediaUserErrors { message }
  }
}`;

const M_UPDATE_PRICE = `
mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
  productVariantsBulkUpdate(productId: $productId, variants: $variants) {
    userErrors { message }
  }
}`;

//helpers

async function gql(query, vars) {
  const r = await fetch(GQL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": TOKEN },
    body: JSON.stringify({ query, variables: vars })
  });
  const j = await r.json();
  if (j.errors) throw new Error(j.errors[0].message);
  return j.data;
}

async function rest(path, method, body = null) {
  const r = await fetch(`${REST}${path}`, {
    method,
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": TOKEN },
    body: body ? JSON.stringify(body) : null
  });
  const j = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(j));
  return j;
}

function makeHandle(t) {
  return t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function variantNumericId(gid) {
  return gid.split("/").pop();
}

/* ---------------------------- Core Logic ---------------------------- */

async function updateVariant(row, productId, handle) {
  const product = (await gql(Q_PRODUCT_BY_HANDLE, { handle })).productByHandle;
  if (!product) return;

  const variant = product.variants.edges[0]?.node;
  if (!variant) return;

  const gid = variant.id;

  // update price
  if (row.variantPrice) {
    await gql(M_UPDATE_PRICE, {
      productId,
      variants: [{ id: gid, price: String(row.variantPrice) }]
    });
    console.log("   ✓ price updated");
  }

  // update SKU (REST only)
  if (row.variantSku) {
    await rest(`/variants/${variantNumericId(gid)}.json`, "PUT", {
      variant: { id: Number(variantNumericId(gid)), sku: String(row.variantSku) }
    });
    console.log("   ✓ SKU updated");
  }
}

async function createProduct(row, handle) {
  const input = {
    title: row.title,
    descriptionHtml: row.description || "",
    handle,
    status: "ACTIVE"
  };

  const res = await gql(M_CREATE_PRODUCT, { input });
  if (res.productCreate.userErrors.length) throw new Error(res.productCreate.userErrors[0].message);

  const product = res.productCreate.product;
  console.log(`   ✓ created`);

  if (row.images) {
    const urls = row.images.split(",").map(s => s.trim()).filter(Boolean);
    if (urls.length) {
      await gql(M_CREATE_MEDIA, {
        productId: product.id,
        media: urls.map(u => ({ originalSource: u, mediaContentType: "IMAGE" }))
      });
      console.log("   ✓ images added");
    }
  }

  await updateVariant(row, product.id, handle);
}

async function updateProduct(row, existing) {
  const input = {
    id: existing.id,
    title: row.title,
    descriptionHtml: row.description || ""
  };

  const res = await gql(M_UPDATE_PRODUCT, { input });
  if (res.productUpdate.userErrors.length) throw new Error(res.productUpdate.userErrors[0].message);

  console.log("   ✓ updated");

  await updateVariant(row, existing.id, existing.handle);
}

/* ---------------------------- Main ---------------------------- */

async function processRow(row) {
  const handle = row.handle || makeHandle(row.title);
  const found = await gql(Q_PRODUCT_BY_HANDLE, { handle });

  if (found.productByHandle) {
    console.log(`Updating: ${row.title}`);
    await updateProduct(row, found.productByHandle);
  } else {
    console.log(`Creating: ${row.title}`);
    await createProduct(row, handle);
  }
}

async function main() {
  const file = process.argv[2] || "products.xlsx";
  const workbook = XLSX.readFile(file);
  const sheet = workbook.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheet], { defval: "" });

  console.log(`Processing ${rows.length} items...\n`);

  for (const row of rows) {
    try {
      await processRow(row);
    } catch (e) {
      console.log("   ✗ Error:", e.message);
    }
    await new Promise(r => setTimeout(r, DELAY));
  }

  console.log("\nDone.");
}

main();
