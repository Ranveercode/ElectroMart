# ⚡ ElectroMart — Complete System Architecture & End-to-End File Connection Guide

> **Note:** This document provides the complete, exhaustive reference for how every single file in the ElectroMart ecosystem connects and works together — tracing data flow from user onboarding and login to catalog exploration, cart synchronization, Indian geolocation billing, order placement, order successful confirmation, AI autonomous actions, and admin control.

---

## 📑 Table of Contents
1. [Master Architecture & Component Map](#1-master-architecture--component-map)
2. [End-to-End Execution Flow (From Login to Order Successful)](#2-end-to-end-execution-flow-from-login-to-order-successful)
   - [Phase 1: User Signup, Nodemailer OTP & Dual-Mode Login](#phase-1-user-signup-nodemailer-otp--dual-mode-login)
   - [Phase 2: Product Catalog & Exploration Flow](#phase-2-product-catalog--exploration-flow)
   - [Phase 3: Shopping Cart & Wishlist Synchronization](#phase-3-shopping-cart--wishlist-synchronization)
   - [Phase 4: Indian Geolocation Billing & Address Validation](#phase-4-indian-geolocation-billing--address-validation)
   - [Phase 5: Order Creation, Email Notification & Order Successful Confirmation](#phase-5-order-creation-email-notification--order-successful-confirmation)
   - [Phase 6: Autonomous Agentic AI Shopping Assistant (Groq Llama 3.1 + LangGraph)](#phase-6-autonomous-agentic-ai-shopping-assistant-groq-llama-31--langgraph)
   - [Phase 7: Admin Portal Control & Order Lifecycle Management](#phase-7-admin-portal-control--order-lifecycle-management)
3. [Exhaustive File-by-File Dependency & Connection Matrix](#3-exhaustive-file-by-file-dependency--connection-matrix)
   - [Frontend Files (`frontend/src/`)](#frontend-files-frontendsrc)
   - [Backend Files (`backend/src/` & `backend/api/`)](#backend-files-backendsrc--backendapi)
   - [Admin Panel Files (`admin/frontend/src/`)](#admin-panel-files-adminfrontendsrc)
   - [Python AI Microservice (`ai-service-python/`)](#python-ai-microservice-ai-service-python)
4. [Database Models & Relationship Schemas](#4-database-models--relationship-schemas)
5. [Environment Variables Reference](#5-environment-variables-reference)

---

## 1. Master Architecture & Component Map

The ElectroMart project consists of four interconnected layers:

```
┌────────────────────────────────────────────────────────────────────────┐
│                   CLIENT LAYER (React 19 + Vite 8 SPA)                 │
│                                                                        │
│   Login.jsx / Signup.jsx  ──►  Products.jsx / Details  ──►  Cart.jsx   │
│            ▲                              │                    │       │
│            │                              ▼                    ▼       │
│     Profile.jsx                   AIChatWidget.jsx        Checkout.jsx │
│            ▲                              │                    │       │
│            └─────────  App.jsx (Central State Hub) ◄───────────┘       │
│                               │                                        │
│                               ▼                                        │
│                      api.js (authFetch)                                │
└───────────────────────────────┬────────────────────────────────────────┘
                                │ HTTPS Requests (JSON + Bearer/Cookie)
                                ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   BACKEND LAYER (Node.js / Express 4)                  │
│                                                                        │
│    Vercel Serverless: api/index.js   OR   Local Server: src/server.js  │
│                               │                                        │
│                               ▼                                        │
│                           src/app.js                                   │
│            (CORS, Helmet, Compression, CookieParser, Morgan)           │
│                               │                                        │
│        ┌──────────────┬───────┴───────┬──────────────┬─────────────┐   │
│        ▼              ▼               ▼              ▼             ▼   │
│   authRoutes    productRoutes    cartRoutes    orderRoutes     aiRoutes│
│        │              │               │              │             │   │
│        ▼              ▼               ▼              ▼             ▼   │
│   authController productContr.   cartController orderContr.    aiContr.│
│     (JWT/Email)   (Mongoose)    (Sync Items)   (Email Confirm) (Proxy) │
│        │              │               │              │             │   │
└────────┼──────────────┼───────────────┼──────────────┼─────────────┼───┘
         │              │               │              │             │
         │              ▼               ▼              ▼             │
         │    ┌───────────────────────────────────────────────┐      │
         │    │           DATABASE LAYER (MongoDB Atlas)      │      │
         └───►│   User.js   •   Product.js   •   Cart.js     │◄─────┘
              │   Order.js  •   ChatHistory.js               │
              └───────────────────────────────────────────────┘
                                       ▲
                                       │ HTTP Internal Calls
                                       │ (with user token)
┌──────────────────────────────────────┴─────────────────────────────────┐
│              AUTONOMOUS AI SERVICE (Python FastAPI + LangGraph)        │
│                                                                        │
│   main.py (/api/shopping/query)  ──►  graph.py (StateGraph)            │
│                                               │                        │
│   ┌───────────────────┬───────────────────────┴───────────────┐        │
│   ▼                   ▼                                       ▼        │
│ nodes/memory.py   nodes/intent.py (Groq Llama 3.1)    nodes/api_nodes.py│
│ (Chat History)    (Natural Language Classification)   (Cart Tool Calls)│
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. End-to-End Execution Flow (From Login to Order Successful)

---

### Phase 1: User Signup, Nodemailer OTP & Dual-Mode Login

#### Step 1.1: Registration Initiated
1. **User Action:** User visits `/signup` and enters Name, Email, and Password in `frontend/src/pages/Signup.jsx`.
2. **Client Request:** `Signup.jsx` dispatches:
   ```javascript
   POST https://electro-mart-qalg.vercel.app/api/auth/register
   Body: { firstName, lastName, email, password }
   ```
3. **Routing:** `backend/src/app.js` routes `/api/auth` $\rightarrow$ `backend/src/routes/authRoutes.js` $\rightarrow$ `authController.register`.
4. **Password Hashing:**
   - In `backend/src/controllers/authController.js`, an unverified `User` instance is created.
   - In `backend/src/models/User.js`, the `userSchema.pre("save")` hook automatically intercepts the plaintext password and hashes it using `bcryptjs.hash(password, 10)`.
5. **OTP Generation & Dispatch:**
   - `authController.js` generates a 6-digit numeric OTP (`Math.floor(100000 + Math.random() * 900000)`).
   - `authController.js` calls `backend/src/utils/sendEmail.js`.
   - `sendEmail.js` uses `nodemailer` configured with Gmail SMTP (`EMAIL_USER`, `EMAIL_PASS`) to send an HTML verification email to the user.
6. **Frontend State:** `Signup.jsx` receives `{ message, email }` and advances its internal UI state to Step 2 (the OTP input screen).

#### Step 1.2: OTP Verification & Account Activation
1. **User Action:** User inputs the 6-digit code received in their email and clicks **Verify OTP**.
2. **Client Request:** `Signup.jsx` dispatches:
   ```javascript
   POST /api/auth/verify
   Body: { email, otp }
   ```
3. **Verification Logic:**
   - `authController.verifyEmail` queries `User.findOne({ email })`.
   - Verifies the OTP matches `user.verificationOTP`.
   - Sets `user.isVerified = true` and clears `user.verificationOTP`.
   - Executes `user.save()`.
4. **Token Generation:**
   - `authController.js` invokes `backend/src/utils/generateToken.js`.
   - `generateToken.js` signs a JSON Web Token using `JWT_ACCESS_SECRET` with 30-day expiration:
     ```javascript
     jwt.sign({ userId }, process.env.JWT_ACCESS_SECRET, { expiresIn: "30d" })
     ```
   - Sets an HTTP-only, secure, `SameSite=None` cookie named `jwt`.
   - Returns the token string in the response JSON payload.
5. **Welcome & Admin Emails:**
   - `authController.js` asynchronously triggers two emails via `sendEmail.js`:
     - Welcome email to the customer.
     - New user alert email to the store administrator.

#### Step 1.3: User Login (Dual-Mode Authentication)
1. **User Action:** Existing user enters Email and Password in `frontend/src/pages/Login.jsx`.
2. **Client Request:** `Login.jsx` dispatches:
   ```javascript
   POST /api/auth/login
   Body: { email, password }
   ```
3. **Credential Check:**
   - `authController.login` fetches the user including password: `User.findOne({ email }).select("+password")`.
   - Compares passwords using the schema method: `await user.matchPassword(enteredPassword)` (`bcrypt.compare`).
   - Checks if `user.isBanned` is true (returns 403) or if `user.isVerified` is false (returns 400).
4. **Dual-Mode Auth Handshake:**
   - The server sets the HTTP-only cookie AND returns `{ token: "..." }` in the response body.
   - In `frontend/src/App.jsx`, `handleLogin(userData)` calls:
     ```javascript
     setToken(userData.token); // Saves to localStorage("electromart_token")
     setIsAuthenticated(true);
     setCurrentUser(userData);
     ```
   - **Why Dual-Mode?** Desktop browsers use the HTTP cookie fallback, while mobile browsers (iOS Safari, Android Chrome) that block cross-origin cookies on third-party domains use the `Authorization: Bearer <token>` header injected by `frontend/src/api.js` (`authFetch`).
5. **User Redirection:** User is redirected to `/products` with full access to their session.

---

### Phase 2: Product Catalog & Exploration Flow

1. **Mounting Catalog:** User navigates to `/products` (`frontend/src/pages/Products.jsx`).
2. **API Request:** `useEffect` triggers:
   ```javascript
   authFetch(`${API}/api/products`)
   ```
3. **Backend Route & Controller:**
   - `backend/src/routes/productRoutes.js` handles `GET /` via `productController.getProducts`.
   - Public route (no JWT required to view products).
   - Supports search parameters: `req.query.keyword` and `req.query.segment`.
4. **Database Query:**
   - `backend/src/models/Product.js` queries MongoDB:
     ```javascript
     Product.find({
       name: { $regex: keyword, $options: "i" },
       segment: { $regex: segment, $options: "i" }
     })
     ```
5. **Client-Side Interactive Filtering:**
   - `Products.jsx` displays products in a responsive grid using the embedded `ProductCard` component.
   - Instant client-side text search (filters name and description).
   - Category segment buttons (Smartphones, Audio, Laptops, Wearables, Accessories).
   - Price sorting dropdown (Price: Low to High / High to Low).
6. **Detailed Product Inspection:**
   - Clicking any product navigates to `/products/:id` (`frontend/src/pages/ProductDetails.jsx`).
   - `ProductDetails.jsx` uses `useParams()` to fetch product details via `GET /api/products/:id`.
   - Queries related products in the same category segment to display at the bottom of the page.
   - Shows stock availability, rating, specifications, and primary action buttons: **Add to Cart** and **Add to Wishlist**.

---

### Phase 3: Shopping Cart & Wishlist Synchronization

#### Step 3.1: Adding an Item to Cart
1. **User Action:** On `ProductCard` or `ProductDetails.jsx`, the user clicks **Add to Cart**.
2. **State Delegation:** Invokes `addToCart(product)` in `frontend/src/App.jsx`.
3. **Quantity Calculation:**
   - `App.jsx` checks if the product is already in the `cartItems` state.
   - If present: calculates `existing.quantity + 1`.
   - If not present: sets quantity to `1`.
4. **Backend Sync:**
   - Dispatches authenticated request:
     ```javascript
     POST /api/cart
     Headers: { Authorization: `Bearer ${token}` }
     Body: { productId, quantity }
     ```
5. **Middleware Guard:**
   - `backend/src/middlewares/authMiddleware.js` (`protect`) decodes the JWT and validates the user.
   - Injects authenticated user into `req.user`.
6. **Controller Logic:**
   - `backend/src/controllers/cartController.js` (`addToCart`) locates the user's cart:
     ```javascript
     let cart = await Cart.findOne({ user: req.user._id });
     ```
   - If the product already exists in `cart.items`, updates its quantity.
   - If new, pushes `{ product: productId, quantity }`.
   - Saves to MongoDB and populates product details:
     ```javascript
     await cart.populate("items.product");
     ```
7. **Frontend Reactive Update:**
   - `App.jsx` receives the populated cart response.
   - Updates `cartItems` state.
   - The **Navbar** cart count badge automatically increments.
   - A floating toast notification confirms: *"Added to cart"*.

#### Step 3.2: Cart Modification & Discount Coupons
1. **User Views Cart:** User navigates to `/cart` (`frontend/src/pages/Cart.jsx`).
2. **Quantity Modulations:**
   - Clicking `+` calls `increaseQuantity(productId)` in `App.jsx`, triggering `POST /api/cart` with `quantity + 1`.
   - Clicking `−` calls `decreaseQuantity(productId)` in `App.jsx`, triggering `POST /api/cart` with `quantity - 1`.
   - Clicking the trash can icon calls `removeFromCart(productId)` $\rightarrow$ `DELETE /api/cart/:productId`.
3. **Coupon Code Application:**
   - Handled directly in `App.jsx` (`applyCoupon`):
     - `SAVE10`: Deducts 10% from the subtotal.
     - `FLAT50`: Deducts a flat ₹50.00 from the order.
   - Saved to `localStorage("electromart_coupon")` to persist across refreshes.
4. **Proceed to Checkout:** User clicks **Proceed to Checkout**, navigating to `/checkout`.

---

### Phase 4: Indian Geolocation Billing & Address Validation

1. **Guard Check:** `frontend/src/pages/Checkout.jsx` checks if `cartItems.length === 0`. If empty, redirects back to `/cart`.
2. **Indian Geolocation Engine:**
   - `Checkout.jsx` imports `INDIA_STATE_CITIES` from `frontend/src/data/indianCities.js`.
   - Contains all **28 Indian States + 8 Union Territories** mapped to **1,100+ cities**.
   - User selects a State $\rightarrow$ the City dropdown instantly updates to show only cities in that state.
3. **Form Fields & Validation:**
   - **Full Name:** Letters only, minimum 3 characters.
   - **Email:** Strict regex format check.
   - **Phone:** `^[6-9]\d{9}$` (validates 10-digit Indian mobile number).
   - **Street Address:** Minimum 8 characters with alphanumeric validation.
   - **State & City:** Selected from cascading dropdowns.
   - **PIN Code:** 6-digit Indian Postal Code regex (`^[1-9][0-9]{5}$`).
   - **Payment Method:** Radio selection between:
     - Cash on Delivery (COD)
     - UPI (Google Pay, PhonePe, Paytm)
     - Credit Card
     - Debit Card
4. **Right-Hand Sidebar Summary:** Displays a live order summary showing items, subtotal, shipping (flat ₹25.00), tax (8%), discount applied, and final total.

---

### Phase 5: Order Creation, Email Notification & Order Successful Confirmation

```
[User clicks "Place Order" on Checkout.jsx]
                   │
                   ▼
1. frontend/src/App.jsx (placeOrder)
   • Compiles order payload:
     - orderItems: mapped from cartItems
     - shippingAddress: billingDetails
     - paymentMethod: selectedMethod
     - itemsPrice, shippingPrice (₹25), taxPrice (8%), discount, totalPrice
   • Sends POST /api/orders via authFetch
                   │
                   ▼
2. backend/src/routes/orderRoutes.js
   • Passes authMiddleware.protect
                   │
                   ▼
3. backend/src/controllers/orderController.js (addOrderItems)
   • Verifies orderItems is not empty
   • Creates record via Order.create(...)
   • Asynchronously calls sendEmail.js with HTML order receipt
                   │
                   ▼
4. backend/src/models/Order.js
   • Persists order to MongoDB Atlas:
     - status: "Processing"
     - isPaid: paymentMethod !== "Cash on Delivery"
     - isDelivered: false
                   │
                   ▼
5. frontend/src/App.jsx (Post-Order Cleanup)
   • Empties cart on server: DELETE /api/cart/clear
   • Clears local cartItems state
   • Clears active coupon from localStorage
   • Redirects user:
     navigate("/order-success", { state: { orderSuccess: createdOrder } })
                   │
                   ▼
6. frontend/src/pages/OrderSuccess.jsx
   • Reads location.state.orderSuccess
   • Displays green checkmark, generated Order ID, and delivery estimate
   • Provides CTAs:
     - "View Order History" ──► navigates to /orders (OrderHistory.jsx)
     - "Continue Shopping"  ──► navigates to /products (Products.jsx)
                   │
                   ▼
7. frontend/src/pages/OrderHistory.jsx
   • Fetches GET /api/orders/myorders
   • Renders chronological list of past orders with status badges and item thumbnails
```

---

### Phase 6: Autonomous Agentic AI Shopping Assistant (Groq Llama 3.1 + LangGraph)

ElectroMart features an autonomous conversational agent embedded as a floating widget on every page.

1. **Chat Widget Initialization:**
   - `frontend/src/components/AIChatWidget.jsx` mounts at the bottom-right of the screen for authenticated users.
   - On opening, calls `GET /api/ai/history` to load the user's last 5 conversation messages from `backend/src/models/ChatHistory.js`.
2. **User Sends a Message:**
   - Example prompt: *"Find wireless headphones under ₹3000 and add one to my cart."*
   - Sends `POST /api/ai/chat` with `{ messages }`.
3. **Backend Proxy:**
   - `backend/src/controllers/aiController.js` extracts the user's JWT authorization token.
   - Forwards the request to the Python microservice:
     ```
     POST http://localhost:8000/api/shopping/query
     Payload: { message, history, user_token }
     ```
4. **Python LangGraph State Machine Execution:**
   - `ai-service-python/main.py` passes the state into `graph.py`.
   - **Memory Node (`nodes/memory.py`):** Normalizes and trims conversation context to the last 10 messages.
   - **Intent Node (`nodes/intent.py`):** Uses Groq API with `llama-3.1-8b-instant` to classify intent (`product_details`, `add_to_cart`, `remove_from_cart`, `checkout`, `unknown`) and extract parameters (product name, quantity).
   - **Tool Execution Node (`nodes/api_nodes.py`):**
     - Queries Node backend: `GET /api/products?keyword=headphones`.
     - Inspects current cart: `GET /api/cart`.
     - Issues authenticated cart update: `POST /api/cart` using the user's token.
   - **Response Node (`nodes/response.py`):** Synthesizes a friendly, natural language confirmation.
5. **Real-Time Client Cart Synchronization:**
   - `AIChatWidget.jsx` receives the AI response and displays it in the chat bubble.
   - If `api_success` is true, it triggers the `onCartUpdated()` callback passed from `App.jsx`.
   - `App.jsx` re-fetches user cart data, updating the cart icon counter in real time without a page refresh.

---

### Phase 7: Admin Portal Control & Order Lifecycle Management

The Admin Portal runs as a dedicated application (port `5174` locally or via its own production deployment).

1. **Authentication Guard:**
   - Checks `GET /api/auth/me`. If `role !== "admin"`, access is denied.
2. **Dashboard Overview (`admin/frontend/src/pages/AdminDashboard.jsx`):**
   - Direct shortcuts to Manage Users, Manage Inventory, and Manage Orders.
3. **Product Management (`ProductList.jsx`, `ProductEdit.jsx`):**
   - Create new products with image preview, segment assignment, stock count, and price.
   - Edit existing products via `PUT /api/products/:id`.
   - Delete discontinued products via `DELETE /api/products/:id`.
4. **User Management (`UserList.jsx`):**
   - Table displaying all registered users with verification and role badges.
   - **Ban/Unban Action:** `PUT /api/users/:id/ban` toggles `isBanned` state (banned users are immediately rejected by `authMiddleware.js`).
   - Self-ban and admin-banning-admin protections are enforced.
5. **Order Lifecycle Fulfillment (`OrderList.jsx`):**
   - View all customer orders across the platform.
   - Orders display status badges: `Processing`, `Shipped`, or `Delivered`.
   - Clicking **Mark Delivered** triggers `PUT /api/orders/:id/deliver`, updating `status = "Delivered"`, setting `isDelivered = true`, and recording `deliveredAt = new Date()`.

---

## 3. Exhaustive File-by-File Dependency & Connection Matrix

### Frontend Files (`frontend/src/`)

| File Path | Primary Functionality | Imported By | Imports & Connections |
|---|---|---|---|
| `main.jsx` | SPA entry point; mounts React to `#root` | `index.html` | `React`, `ReactDOM`, `BrowserRouter`, `App.jsx`, `index.css` |
| `App.jsx` | Central state manager, client router, and navigation bar | `main.jsx` | All page components, `api.js`, `ProtectedRoute.jsx`, `AIChatWidget.jsx` |
| `api.js` | API base URL config, token helpers (`getToken`, `setToken`), `authFetch` wrapper | `App.jsx`, `AIChatWidget.jsx` | Native Fetch API, `localStorage` |
| `index.css` | Complete 1,918-line vanilla CSS design system | `main.jsx` | Global stylesheet applied to all components |
| `data/indianCities.js` | Comprehensive dictionary of 36 Indian States/UTs to 1,100+ cities | `Checkout.jsx` | Static array & object exports |
| `components/ProtectedRoute.jsx` | Route guard that enforces authentication and admin role checks | `App.jsx` | `Navigate` from `react-router-dom` |
| `components/AIChatWidget.jsx` | Floating AI conversation panel with real-time tool execution sync | `App.jsx` | `api.js` (`authFetch`, `API`), inline styles |
| `pages/Login.jsx` | User sign-in page with password visibility toggle | `App.jsx` | `api.js` (`API`), `Link`, `useNavigate` |
| `pages/Signup.jsx` | 2-step registration: registration details followed by email OTP entry | `App.jsx` | `api.js` (`API`), `Link`, `useNavigate` |
| `pages/ForgotPassword.jsx` | Password reset interface (demo mode) | `App.jsx` | `Link`, `useNavigate` |
| `pages/Products.jsx` | Product catalog with live search, segment filter tags, and price sorting | `App.jsx` | `authFetch`, inline `ProductCard`, `Link` |
| `pages/ProductDetails.jsx` | Individual product view with specifications, related items, and actions | `App.jsx` | `useParams`, `authFetch`, `Link` |
| `pages/Cart.jsx` | Shopping cart showing item quantities, totals, and coupon inputs | `App.jsx` | `Link`, props from `App.jsx` |
| `pages/Checkout.jsx` | Cascading Indian state/city address verification and payment selection | `App.jsx` | `INDIAN_STATE_CITIES`, `Link`, `useNavigate` |
| `pages/OrderSuccess.jsx` | Post-checkout confirmation page showing order ID and details | `App.jsx` | `useLocation`, `useNavigate`, `Link` |
| `pages/OrderHistory.jsx` | List of user's past purchases with status tracking badges | `App.jsx` | `Link`, props from `App.jsx` |
| `pages/Wishlist.jsx` | Saved favorite products with one-click transfer to cart | `App.jsx` | `Link`, props from `App.jsx` |
| `pages/Profile.jsx` | 931-line multi-panel account manager (Security, Addresses, Cards, UPI) | `App.jsx` | `authFetch`, `localStorage` |

---

### Backend Files (`backend/src/` & `backend/api/`)

| File Path | Primary Functionality | Imported By | Imports & Connections |
|---|---|---|---|
| `backend/api/index.js` | Vercel Serverless entry wrapper with connection caching | Vercel runtime | `../src/app.js`, `mongoose`, `dotenv` |
| `backend/src/server.js` | Local development server entry (`PORT=5000`) | `package.json` (`npm run dev`) | `dotenv`, `mongoose`, `./app.js` |
| `backend/src/app.js` | Express app configuration, security middleware, and route mounts | `server.js`, `api/index.js` | All routes, `helmet`, `cors`, `cookie-parser`, `morgan` |
| `backend/src/middlewares/authMiddleware.js` | Dual-mode JWT verification (`Bearer` header or cookie) & Admin guard | Protected route files | `User.js`, `jsonwebtoken` |
| `backend/src/routes/authRoutes.js` | Endpoints for `/api/auth` (signup, verify, login, logout, me) | `app.js` | `authController.js`, `authMiddleware.js` |
| `backend/src/controllers/authController.js` | Handles user registration, OTP generation, login, and token issue | `authRoutes.js` | `User.js`, `generateToken.js`, `sendEmail.js` |
| `backend/src/routes/productRoutes.js` | Endpoints for `/api/products` (public catalog + admin CRUD) | `app.js` | `productController.js`, `authMiddleware.js` |
| `backend/src/controllers/productController.js` | Product queries with regex keyword/segment filters, admin CRUD | `productRoutes.js` | `Product.js` |
| `backend/src/routes/cartRoutes.js` | Endpoints for `/api/cart` (get, add/update, remove, clear) | `app.js` | `cartController.js`, `authMiddleware.js` |
| `backend/src/controllers/cartController.js` | Manages single cart per user; updates item quantities | `cartRoutes.js` | `Cart.js`, `Product.js` |
| `backend/src/routes/orderRoutes.js` | Endpoints for `/api/orders` (place, myorders, getById, admin orders) | `app.js` | `orderController.js`, `authMiddleware.js` |
| `backend/src/controllers/orderController.js` | Creates orders, triggers confirmation emails, updates delivery status | `orderRoutes.js` | `Order.js`, `Product.js`, `sendEmail.js` |
| `backend/src/routes/userRoutes.js` | Endpoints for `/api/users` (wishlist toggle, admin user moderation) | `app.js` | `userController.js`, `authMiddleware.js` |
| `backend/src/controllers/userController.js` | Wishlist toggling, user list retrieval, user banning/deletion | `userRoutes.js` | `User.js` |
| `backend/src/routes/aiRoutes.js` | Endpoints for `/api/ai` (chat proxy and chat history) | `app.js` | `aiController.js`, `authMiddleware.js` |
| `backend/src/controllers/aiController.js` | Proxies user chat to Python LangGraph service; retrieves history | `aiRoutes.js` | `ChatHistory.js`, external Python endpoint |
| `backend/src/utils/generateToken.js` | Signs 30-day JWTs and configures cross-site HTTP cookies | `authController.js` | `jsonwebtoken` |
| `backend/src/utils/sendEmail.js` | Sends transactional HTML emails via Gmail SMTP | `authController.js`, `orderController.js` | `nodemailer` |
| `backend/src/models/User.js` | User schema with bcrypt pre-save password hashing and match method | Controllers, Middleware | `mongoose`, `bcryptjs` |
| `backend/src/models/Product.js` | Product schema with stock, segments, ratings, and descriptions | Controllers, Models | `mongoose` |
| `backend/src/models/Cart.js` | Cart schema enforcing a 1-to-1 relationship with User | `cartController.js` | `mongoose` (References `User`, `Product`) |
| `backend/src/models/Order.js` | Order schema storing items, addresses, payment status, and delivery | `orderController.js` | `mongoose` (References `User`, `Product`) |
| `backend/src/models/ChatHistory.js` | AI chat history schema with 7-day TTL auto-deletion index | `aiController.js` | `mongoose` (References `User`) |

---

### Admin Panel Files (`admin/frontend/src/`)

| File Path | Primary Functionality | Imported By | Imports & Connections |
|---|---|---|---|
| `main.jsx` | Admin React SPA entry point | `index.html` | `React`, `ReactDOM`, `BrowserRouter`, `App.jsx` |
| `App.jsx` | Admin auth context, sidebar navigation, and route definitions | `main.jsx` | Admin pages, `react-router-dom` |
| `pages/AdminDashboard.jsx` | High-level metrics view with quick navigation cards | `App.jsx` | `Link` |
| `pages/UserList.jsx` | User audit table with one-click Ban/Unban and Delete actions | `App.jsx` | `fetch` to `/api/users`, `/api/users/:id/ban` |
| `pages/ProductList.jsx` | Inventory table with edit and delete shortcuts | `App.jsx` | `fetch` to `/api/products`, `Link` |
| `pages/ProductEdit.jsx` | Dual-mode form for adding new products or editing existing ones | `App.jsx` | `fetch` to `/api/products/:id`, `useNavigate` |
| `pages/OrderList.jsx` | Order tracking table with one-click "Mark Delivered" action | `App.jsx` | `fetch` to `/api/orders`, `/api/orders/:id/deliver` |

---

### Python AI Microservice (`ai-service-python/`)

| File Path | Primary Functionality | Imported By | Imports & Connections |
|---|---|---|---|
| `main.py` | FastAPI server exposing `/api/shopping/query` and `/health` | ASGI runtime | `graph.py`, `state.py`, `fastapi` |
| `config.py` | Reads environment variables (`GROQ_API_KEY`, `GROQ_MODEL`, backend URL) | All nodes | `pydantic-settings`, `os` |
| `state.py` | `TypedDict` defining the data schema passed between LangGraph nodes | `graph.py`, all nodes | `typing.TypedDict` |
| `graph.py` | LangGraph `StateGraph` definition and execution router | `main.py` | `langgraph`, all node modules |
| `nodes/memory.py` | Trims conversation history to the last 10 messages | `graph.py` | `state.py` |
| `nodes/intent.py` | Uses Groq Llama 3.1 to classify user intent and extract entities | `graph.py` | `llm.py`, `config.py` |
| `nodes/api_nodes.py` | Executes actions (product search, cart add/remove, checkout) | `graph.py` | `backend_api.py`, `state.py` |
| `nodes/response.py` | Generates customer-facing natural language responses | `graph.py` | `llm.py`, `state.py` |
| `services/llm.py` | ChatGroq singleton initialized with Llama 3.1 | Node modules | `langchain_groq.ChatGroq` |
| `services/backend_api.py` | Async HTTP client (`httpx`) calling the Node.js Express backend | `api_nodes.py` | `httpx` |

---

## 4. Database Models & Relationship Schemas

```mermaid
erDiagram
    USER ||--o{ ORDER : "places"
    USER ||--|| CART : "owns"
    USER ||--o{ CHAT_HISTORY : "converses"
    USER }o--o{ PRODUCT : "wishlists"
    CART ||--|{ CART_ITEM : "contains"
    PRODUCT ||--o{ CART_ITEM : "referenced_by"
    ORDER ||--|{ ORDER_ITEM : "contains"
    PRODUCT ||--o{ ORDER_ITEM : "referenced_by"

    USER {
        ObjectId _id PK
        string firstName
        string lastName
        string email UK
        string password "Hashed with bcrypt (select: false)"
        string role "user | admin"
        ObjectId[] wishlist FK
        boolean isVerified
        string verificationOTP
        boolean isBanned
        Date createdAt
    }

    PRODUCT {
        ObjectId _id PK
        string name
        string segment "Smartphones | Audio | Laptops..."
        number price
        string image
        string description
        number stock
        number rating
        number reviews
    }

    CART {
        ObjectId _id PK
        ObjectId user FK,UK
        Array items "Array of { product: ObjectId, quantity: number }"
        Date updatedAt
    }

    ORDER {
        ObjectId _id PK
        ObjectId user FK
        Array orderItems
        Object shippingAddress "address, city, postalCode, country, phone"
        string paymentMethod "COD | UPI | Credit Card | Debit Card"
        number itemsPrice
        number shippingPrice
        number taxPrice
        number totalPrice
        string status "Processing | Shipped | Delivered | Cancelled"
        boolean isDelivered
        Date deliveredAt
    }

    CHAT_HISTORY {
        ObjectId _id PK
        ObjectId user FK
        string role "user | assistant"
        string content
        Date createdAt "TTL: Expires automatically after 7 days"
    }
```

---

## 5. Environment Variables Reference

### Backend (`backend/.env`)
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/electromart?retryWrites=true&w=majority
JWT_ACCESS_SECRET=your_super_secret_jwt_access_key
JWT_REFRESH_SECRET=your_super_secret_jwt_refresh_key
GROQ_API_KEY=gsk_your_groq_api_key_here
EMAIL_SERVICE=gmail
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_16_character_app_password
CLIENT_URL=http://localhost:5173
ADMIN_URL=http://localhost:5174
PYTHON_API_URL=http://localhost:8000
```

### Python AI Microservice (`ai-service-python/.env`)
```env
GROQ_API_KEY=gsk_your_groq_api_key_here
GROQ_MODEL=llama-3.1-8b-instant
BACKEND_BASE_URL=http://localhost:5000
```

