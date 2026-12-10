# Scented Candle Store

A full-stack e-commerce project with a customer storefront and a dashboard for the store operator.

**[Download the complete project (.zip)](https://github.com/kienphuoc/scented-candle-store/raw/refs/heads/main/project-source.zip)** · [Browse the database schema](schema.sql)

The files displayed here are selected code samples for review. To run the project, extract the linked ZIP into an empty folder. It contains the complete directory structure, database scripts and setup instructions.

**Academic project · March – June 2026**

**Stack** · React, Vite, CSS, Node.js, Express, MySQL, VNPay

![Storefront with the candle collection and featured products](storefront.png)

## Shopping and checkout

Customers browse products, select quantities, apply a discount code and choose a payment method. The server maintains the cart and checks the coupon conditions. VNPay payment requests have a 15-minute window. The Express API signs the outgoing sandbox payment request. The React return page displays the result.

![Cart with quantities, a discount field and payment options](cart.png)

## Store management

The dashboard lets an administrator manage products, categories, coupons and orders, and review revenue. Product images are uploaded from the browser through the FileReader API.

![Product management with pricing and stock levels](admin-products.png)

## Engineering decisions

- **Data model.** The 10 MySQL tables cover users, categories, products, orders, order items, cart items, reviews, wishlists, coupons and payments.
- **Referential integrity.** The project report describes migrating from MyISAM to InnoDB to support foreign keys.
- **Asynchronous updates.** Switching to `mysql2/promise` and `async/await` made dependent database operations run in order.
- **Image uploads.** I traced HTTP 413 errors to the JSON body size for Base64 product images and adjusted the Express payload limit for the project.

Screenshots show the Vietnamese interface from the academic project report.

## Source guide

The [Express API](server.js) groups checkout, product management, reviews and payments. During a successful payment update it locks the product rows, checks stock and commits the quantity changes together. The [cart](CartPage.jsx) and [admin dashboard](AdminDashboard.jsx) show the two main React workflows.

## Local setup

Run these steps inside the extracted project directory.

1. Use Node.js 22.12+ and an empty MySQL 8 database named `doan_nenthom`. Import [database/schema.sql](schema.sql).
2. In `backend`, copy `.env.example` to `.env`. Set your database user and password. Configure your own sandbox merchant settings to try VNPay.
3. Run `npm ci` and then `npm start` in `backend` for the API at `http://localhost:5000`.
4. In another terminal, run `npm ci` and then `npm run dev` from `frontend`. Open `http://localhost:5173`. The sandbox return page is `/vnpay_return`.

Use synthetic product and account data locally. The screenshots come from the academic report. This checkout is a sandbox demonstration.
