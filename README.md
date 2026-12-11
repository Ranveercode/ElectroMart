<div align="center">

# ⚡ ElectroMart — Full-Stack Autonomous AI E-Commerce Platform

**An enterprise-grade, decoupled MERN e-commerce ecosystem featuring an autonomous conversational shopping assistant powered by LangGraph & Groq (Llama 3.1) with end-to-end tool execution.**

[![Live Demo](https://img.shields.io/badge/🌐_Live_Store-electro--mart-blue?style=for-the-badge)](https://electro-mart-bawe-omega.vercel.app)
[![API Backend](https://img.shields.io/badge/⚡_API_Server-Vercel_Serverless-black?style=for-the-badge)](https://electro-mart-qalg.vercel.app)
[![Admin Portal](https://img.shields.io/badge/🔧_Admin_Portal-Dashboard-orange?style=for-the-badge)](https://electro-mart-admin-panel.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](LICENSE)

<br/>

![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Groq](https://img.shields.io/badge/Groq_Cloud-Llama_3.1-f55036?style=flat-square)
![LangGraph](https://img.shields.io/badge/LangGraph-Python_AI-blueviolet?style=flat-square)
![JWT](https://img.shields.io/badge/JWT-Dual_Mode_Auth-black?style=flat-square&logo=jsonwebtokens)

</div>

---

## 📑 Table of Contents
1. [System Architecture & Master Connection Flow](#-system-architecture--master-connection-flow)
2. [End-to-End User Journey (From Login to Order Successful)](#-end-to-end-user-journey)
   - [Step 1: Registration, Nodemailer OTP & Dual-Mode Login](#step-1-registration-otp-verification--login-flow)
   - [Step 2: Product Exploration & Catalog Filtering](#step-2-product-catalog--detail-flow)
   - [Step 3: Cart Management & Synchronized State](#step-3-cart--wishlist-lifecycle-flow)
   - [Step 4: Geolocation Billing & Address Validation](#step-4-cascading-geolocation-checkout--billing)
   - [Step 5: Order Placement, Email Notification & Confirmation](#step-5-order-creation-email-notification--order-success)
   - [Step 6: Autonomous AI Agent Flow (Groq + LangGraph)](#step-6-autonomous-ai-agent-interaction-flow)
   - [Step 7: Admin Management Portal](#step-7-admin-portal-lifecycle)
3. [Exhaustive File-by-File Dependency & Connection Matrix](#-exhaustive-file-by-file-dependency-matrix)
4. [Database Models & Relationship Schema](#-database-models--relationships)
5. [Local Development & Environment Setup](#-local-development--setup)

---

## 🏗️ System Architecture & Master Connection Flow

ElectroMart is composed of four decoupled subsystems that operate synchronously:
1. **Frontend (Customer Web App):** React 19 + Vite SPA with zero CSS framework overhead.
2. **Backend (Core REST API):** Express 4 + Mongoose on Node.js / Vercel Serverless.
3. **Admin Panel:** Standalone React SPA with dedicated role-gated routes.
4. **AI Microservice:** Python FastAPI + LangGraph state machine powered by Groq Llama 3.1.

### Master Architecture Map

```mermaid
flowchart TD
    subgraph Client Layer [Frontend Client Layer]
        UI[Customer SPA: App.jsx]
        AUTH_PAGE[Login.jsx / Signup.jsx]
        CATALOG[Products.jsx / ProductDetails.jsx]
        CART_PAGE[Cart.jsx]
        CHECKOUT_PAGE[Checkout.jsx]
        SUCCESS_PAGE[OrderSuccess.jsx]
        CHAT_UI[AIChatWidget.jsx]
        API_HELPER[api.js: authFetch / getToken]
    end

    subgraph Backend Layer [Node.js / Express REST API]
        ENTRY[backend/api/index.js & server.js]
        APP[app.js: Middleware + Route Mounts]
        
        subgraph Middlewares
            AUTH_MID[middlewares/authMiddleware.js]
        end

        subgraph Routes
            R_AUTH[routes/authRoutes.js]
            R_PROD[routes/productRoutes.js]
            R_CART[routes/cartRoutes.js]
            R_ORDER[routes/orderRoutes.js]
            R_USER[routes/userRoutes.js]
            R_AI[routes/aiRoutes.js]
        end

        subgraph Controllers
            C_AUTH[controllers/authController.js]
            C_PROD[controllers/productController.js]
            C_CART[controllers/cartController.js]
            C_ORDER[controllers/orderController.js]
            C_USER[controllers/userController.js]
            C_AI[controllers/aiController.js]
        end

        subgraph Utils
            U_TOKEN[utils/generateToken.js]
            U_EMAIL[utils/sendEmail.js]
        end
    end

    subgraph Database Layer [MongoDB Atlas]
        M_USER[(User Schema)]
        M_PROD[(Product Schema)]
        M_CART[(Cart Schema)]
        M_ORDER[(Order Schema)]
        M_CHAT[(ChatHistory Schema)]
    end

    subgraph AI Service [Python LangGraph Microservice]
        FAST_API[ai-service-python/main.py]
        GRAPH[graph.py: State Machine]
        INTENT[nodes/intent.py: Llama 3.1 on Groq]
        TOOLS[nodes/api_nodes.py: Cart/Search Engine]
    end

    %% Client Layer Internal Connections
    UI --> AUTH_PAGE
    UI --> CATALOG
    UI --> CART_PAGE
    UI --> CHECKOUT_PAGE
    UI --> SUCCESS_PAGE
    UI --> CHAT_UI
    AUTH_PAGE & CATALOG & CART_PAGE & CHECKOUT_PAGE & CHAT_UI --> API_HELPER

    %% Client to Backend
    API_HELPER -->|HTTPS / JSON + Bearer/Cookie| ENTRY
    ENTRY --> APP
    APP --> R_AUTH & R_PROD & R_CART & R_ORDER & R_USER & R_AI

    %% Routes through Auth Middleware to Controllers
    R_AUTH --> C_AUTH
    R_PROD --> C_PROD
    R_CART --> AUTH_MID --> C_CART
    R_ORDER --> AUTH_MID --> C_ORDER
    R_USER --> AUTH_MID --> C_USER
    R_AI --> AUTH_MID --> C_AI

    %% Controller to Utilities
    C_AUTH --> U_TOKEN
    C_AUTH & C_ORDER --> U_EMAIL

    %% Controllers to Models
    C_AUTH & C_USER --> M_USER
    C_PROD --> M_PROD
    C_CART --> M_CART & M_PROD
    C_ORDER --> M_ORDER & M_CART
    C_AI --> M_CHAT

    %% AI Pipeline
    C_AI -->|Forward query + token| FAST_API
    FAST_API --> GRAPH --> INTENT --> TOOLS
    TOOLS -->|Internal HTTP Call with JWT| R_PROD & R_CART & R_ORDER
```

---

## 🔄 End-to-End User Journey

Here is the exact step-by-step execution path tracing every file, variable, and database mutation from initial user onboarding to billing, order placement, and delivery.

---

### Step 1: Registration, OTP Verification & Login Flow

```
[User Browser]
      │
      ▼
1. Signup.jsx (Step 1: Enter Name, Email, Password)
      │  Sends POST /api/auth/register
      ▼
2. backend/src/routes/authRoutes.js
      │  Dispatches to authController.register
      ▼
3. backend/src/controllers/authController.js
      │  • Validates payload (Zod / checks duplicate)
      │  • Generates 6-digit numeric OTP (Math.random)
      │  • Creates unverified User document
      ▼
4. backend/src/models/User.js
      │  • mongoose pre("save") hook intercepts password
      │  • Hashes password with bcryptjs (10 salt rounds)
      │  • Persists to MongoDB Atlas
      ▼
5. backend/src/utils/sendEmail.js
      │  • Connects to Gmail SMTP via Nodemailer
      │  • Dispatches HTML email containing 6-digit OTP code
      ▼
[User receives OTP via Email]
      │
      ▼
6. Signup.jsx (Step 2: Enter 6-digit OTP)
      │  Sends POST /api/auth/verify { email, otp }
      ▼
7. backend/src/controllers/authController.js (verifyEmail)
      │  • Compares user.verificationOTP
      │  • Sets user.isVerified = true, clears OTP
      │  • Calls utils/generateToken.js
      ▼
8. backend/src/utils/generateToken.js
      │  • Signs JWT with JWT_ACCESS_SECRET (expires in 30d)
      │  • Sets HTTP-only, secure, SameSite=None cookie
      │  • Returns token string in JSON payload
      ▼
9. frontend/src/api.js & App.jsx
      │  • setToken(token) stores JWT in localStorage("electromart_token")
      │  • Sets isAuthenticated = true, currentUser = user data
      │  • Triggers fetchUserData() to load cart and wishlist
      ▼
[User redirected to /products]
```

#### Dual-Mode Authentication Logic
Mobile browsers (notably iOS Safari and Android Chrome) frequently restrict cross-site third-party cookies when the frontend (`*.vercel.app`) and backend (`*.vercel.app`) run on different subdomains. 
- **Header Mode:** `frontend/src/api.js` (`authFetch`) explicitly reads `localStorage.getItem("electromart_token")` and attaches `Authorization: Bearer <token>`.
- **Cookie Mode:** Standard requests pass `credentials: "include"` as a resilient fallback.
- **Backend Inspection (`authMiddleware.js`):** Checks `req.headers.authorization` first, then falls back to `req.cookies.jwt`.

---

### Step 2: Product Catalog & Detail Flow

```
1. frontend/src/pages/Products.jsx
      │  On component mount (useEffect):
      │  Calls authFetch(`${API}/api/products`)
      ▼
2. backend/src/routes/productRoutes.js
      │  GET / → productController.getProducts (Public access)
      ▼
3. backend/src/controllers/productController.js
      │  • Reads query parameters: req.query.keyword, req.query.segment
      │  • Builds dynamic regex filters
      ▼
4. backend/src/models/Product.js
      │  Product.find(filter) queries MongoDB Atlas
      ▼
5. frontend/src/pages/Products.jsx & ProductDetails.jsx
      │  • Renders responsive grid of ProductCard components
      │  • Provides instant client-side search, segment filtering, and price sorting
      │  • Clicking a card navigates to /products/:id (ProductDetails.jsx)
      │  • ProductDetails.jsx queries GET /api/products/:id and pulls related segment products
```

---

### Step 3: Cart & Wishlist Lifecycle Flow

```
[User clicks "Add to Cart" on ProductCard or ProductDetails]
      │
      ▼
1. frontend/src/App.jsx (addToCart handler)
      │  • Checks if item exists in state to calculate new quantity
      │  • Issues POST /api/cart with body: { productId, quantity }
      ▼
2. backend/src/routes/cartRoutes.js
      │  Protected by authMiddleware.protect
      ▼
3. backend/src/middlewares/authMiddleware.js
      │  • Verifies JWT bearer token or cookie
      │  • Verifies user is not banned (isBanned === false)
      │  • Injects authenticated user into req.user
      ▼
4. backend/src/controllers/cartController.js (addToCart)
      │  • Finds active user's cart: Cart.findOne({ user: req.user._id })
      │  • If item exists, updates quantity; else pushes new { product, quantity }
      │  • Executes cart.save()
      │  • Executes .populate("items.product") to resolve product details
      ▼
5. frontend/src/App.jsx
      │  • Receives populated cart
      │  • Updates cartItems React state
      │  • Triggers immediate Navbar cart badge update
      │  • Dispatches toast alert: "Product added to cart"
```

---

### Step 4: Cascading Geolocation Checkout & Billing

When the user navigates to `/checkout`, full client-side billing validation ensures error-free fulfillment.

```
1. frontend/src/pages/Checkout.jsx
      │  • Checks if cartItems.length === 0 -> redirects back to /cart
      │  • Imports comprehensive data mapping:
      │    import { INDIA_STATE_CITIES } from "../data/indianCities.js"
      ▼
2. Cascading Indian State & City Selection:
      │  • State dropdown displays all 36 Indian States & Union Territories
      │  • Selecting a State triggers handleStateChange()
      │  • City dropdown dynamically populates with 1,100+ mapped cities
      ▼
3. Real-Time Regex Validation on Billing Form:
      │  • Full Name: Minimum 3 characters (letters only)
      │  • Phone Number: ^[6-9]\d{9}$ (Valid 10-digit Indian mobile number)
      │  • Address: Minimum 8 characters, alphanumeric validation
      │  • ZIP Code: 6-digit Indian PIN code format
      │  • Payment Method: Selection of COD, UPI, Credit Card, or Debit Card
      ▼
4. Form Submission:
      │  Calls onPlaceOrder(formData, paymentMethod) defined in App.jsx
```

---

### Step 5: Order Creation, Email Notification & Order Success

```
1. frontend/src/App.jsx (placeOrder)
      │  • Calculates financial breakdown:
      │      - itemsPrice: Σ (price × qty)
      │      - shippingPrice: Flat ₹25.00
      │      - taxPrice: 8% of itemsPrice
      │      - discount: Applied based on coupon (SAVE10 or FLAT50)
      │      - totalPrice: itemsPrice + shippingPrice + taxPrice - discount
      │  • Dispatches POST /api/orders via authFetch
      ▼
2. backend/src/routes/orderRoutes.js
      │  Passes through authMiddleware.protect
      ▼
3. backend/src/controllers/orderController.js (addOrderItems)
      │  • Verifies orderItems array is non-empty
      │  • Instantiates new Order document:
      │      Order.create({ user: req.user._id, orderItems, shippingAddress, prices... })
      │  • Non-blocking email dispatch:
      │      sendEmail({ to: user.email, subject: "Order Confirmation", html: ... })
      ▼
4. backend/src/models/Order.js
      │  Persists order record with status: "Processing", isPaid: false/true
      ▼
5. frontend/src/App.jsx
      │  • Automatically clears the shopping cart:
      │      authFetch(`${API}/api/cart/clear`, { method: "DELETE" })
      │  • Clears coupon state from localStorage
      │  • Navigates user:
      │      navigate("/order-success", { state: { orderSuccess: createdOrder } })
      ▼
6. frontend/src/pages/OrderSuccess.jsx
      │  • Renders confirmation badge, generated Order ID, delivery timeline
      │  • Displays CTA links: "View Order History" (/orders) or "Continue Shopping" (/products)
      ▼
7. frontend/src/pages/OrderHistory.jsx
      │  • Fetches GET /api/orders/myorders
      │  • Lists all completed orders with product thumbnails, timestamps, and status
```

---

### Step 6: Autonomous AI Agent Interaction Flow

ElectroMart features an agentic AI assistant capable of reasoning over user requests and directly mutating cart and order states.

```
[User chats with AIChatWidget: "Add 2 Noise smartwatches to my cart"]
      │
      ▼
1. frontend/src/components/AIChatWidget.jsx
      │  • Gathers conversation history
      │  • Sends POST /api/ai/chat with { messages }
      ▼
2. backend/src/controllers/aiController.js
      │  • Extracts user's JWT authorization token
      │  • Proxies request to Python FastAPI AI service:
      │    POST ${PYTHON_API_URL}/api/shopping/query
      ▼
3. ai-service-python/main.py & graph.py (LangGraph Workflow)
      │
      ├─► [Memory Node] (nodes/memory.py)
      │     Summarizes and trims history to last 10 turns.
      │
      ├─► [Intent Node] (nodes/intent.py)
      │     Groq Llama 3.1 classifies intent:
      │     -> intent: "add_to_cart", entities: { product: "Noise", quantity: 2 }
      │
      ├─► [Router Conditional Edge]
      │     Routes dynamically to tool execution node.
      │
      ├─► [API Tool Execution Node] (nodes/api_nodes.py)
      │     • Calls GET /api/products?keyword=Noise
      │     • Resolves matching Product ID
      │     • Calls GET /api/cart to inspect current count
      │     • Issues authenticated POST /api/cart on behalf of user
      │
      └─► [Response Generation Node] (nodes/response.py)
            Synthesizes conversational confirmation:
            "I've added 2 Noise ColorFit smartwatches to your cart!"
      ▼
4. Frontend Widget Sync
      │  • AIChatWidget renders AI reply
      │  • Fires onCartUpdated() callback
      │  • App.jsx re-fetches user cart; cart counter increments in real-time
```

---

### Step 7: Admin Portal Lifecycle

The administrative interface runs on a dedicated port (`:5174`) / sub-domain:
- **Authentication:** Gated by `authMiddleware.admin` ensuring `req.user.role === "admin"`.
- **Product Management (`ProductList.jsx`, `ProductEdit.jsx`):** Allows instant inventory addition, price changes, image URL updates, and deletions (`POST/PUT/DELETE /api/products`).
- **User Audits (`UserList.jsx`):** Inspect all registered accounts; toggle `isBanned` status via `PUT /api/users/:id/ban`.
- **Order Fulfillment (`OrderList.jsx`):** Real-time list of all placed orders. Admins can update lifecycle stages to `"Delivered"` via `PUT /api/orders/:id/deliver`.

---

## 📂 Exhaustive File-by-File Dependency Matrix

Below is the definitive reference of every file across the ElectroMart codebase, explaining its architectural role, inbound dependencies, and outbound connections.

### 1. Frontend Customer Application (`frontend/`)

| File Path | Role / Functionality | Imported By | Outbound Connections / Imports |
|---|---|---|---|
| `frontend/src/main.jsx` | React SPA bootstrap entry point | HTML root | `React`, `ReactDOM`, `BrowserRouter`, `App.jsx`, `index.css` |
| `frontend/src/App.jsx` | Central state hub, route dispatcher, navbar, auth sync | `main.jsx` | All pages, `api.js`, `ProtectedRoute.jsx`, `AIChatWidget.jsx` |
| `frontend/src/api.js` | Core networking abstraction, token storage, `authFetch` | `App.jsx`, `AIChatWidget.jsx` | Native Fetch API, `localStorage` |
| `frontend/src/index.css` | 1,918 lines of zero-framework custom design tokens & CSS | `main.jsx` | Root stylesheet applied globally across all components |
| `frontend/src/data/indianCities.js` | 28 States + 8 UTs mapped to 1,100+ cities | `Checkout.jsx` | Static data dictionary export |
| `frontend/src/components/ProtectedRoute.jsx` | Higher-order route guard for auth and admin verification | `App.jsx` | `Navigate` from `react-router-dom` |
| `frontend/src/components/AIChatWidget.jsx` | Floating AI conversation panel with cart tool triggering | `App.jsx` | `api.js` (`authFetch`, `API`), internal CSS |
| `frontend/src/pages/Login.jsx` | Dual-mode login interface with password visibility toggle | `App.jsx` | `API` from `api.js`, `Link`, `useNavigate` |
| `frontend/src/pages/Signup.jsx` | Two-phase registration (Details submission → Email OTP verification) | `App.jsx` | `API` from `api.js`, `Link`, `useNavigate` |
| `frontend/src/pages/ForgotPassword.jsx` | Demo-mode recovery interface | `App.jsx` | `Link`, `useNavigate` |
| `frontend/src/pages/Products.jsx` | Interactive catalog with instant search, segment tags, price sort | `App.jsx` | `authFetch`, `ProductCard` (inline), `Link` |
| `frontend/src/pages/ProductDetails.jsx` | Deep-dive product viewer with specs, related items, actions | `App.jsx` | `useParams`, `authFetch`, `Link` |
| `frontend/src/pages/Cart.jsx` | Shopping cart with quantity modulators, coupon input, totals | `App.jsx` | `Link`, props from `App.jsx` |
| `frontend/src/pages/Checkout.jsx` | Comprehensive checkout with address validation & city cascade | `App.jsx` | `INDIAN_STATE_CITIES`, `Link`, `useNavigate` |
| `frontend/src/pages/OrderSuccess.jsx` | Post-checkout landing page with order metadata | `App.jsx` | `useLocation`, `useNavigate`, `Link` |
| `frontend/src/pages/OrderHistory.jsx` | Chronological list of user's past purchases & status tracker | `App.jsx` | `Link`, props from `App.jsx` |
| `frontend/src/pages/Wishlist.jsx` | Saved favorite products with 1-click cart transfer | `App.jsx` | `Link`, props from `App.jsx` |
| `frontend/src/pages/Profile.jsx` | Multi-panel customer portal (Security, Addresses, Cards, UPI) | `App.jsx` | `authFetch`, `localStorage` addresses & cards |

---

### 2. Backend REST API (`backend/`)

| File Path | Role / Functionality | Imported By | Outbound Connections / Imports |
|---|---|---|---|
| `backend/api/index.js` | Vercel Serverless entry wrapper with connection pooling | Vercel runtime | `../src/app.js`, `mongoose`, `dotenv` |
| `backend/src/server.js` | Local Node.js development server entry (`PORT=5000`) | CLI dev script | `dotenv`, `mongoose`, `./app.js` |
| `backend/src/app.js` | Express app configuration, CORS allowlisting, route mounts | `server.js`, `api/index.js` | All routes, `helmet`, `cors`, `cookie-parser`, `morgan` |
| `backend/src/middlewares/authMiddleware.js` | Dual-mode token verification (Bearer/Cookie) & Admin guard | Protected routes | `User.js`, `jsonwebtoken` |
| `backend/src/routes/authRoutes.js` | Endpoints for signup, verify OTP, login, logout, getMe | `app.js` | `authController.js`, `authMiddleware.js` |
| `backend/src/controllers/authController.js` | Authentication handlers, OTP verification, bcrypt comparison | `authRoutes.js` | `User.js`, `generateToken.js`, `sendEmail.js` |
| `backend/src/routes/productRoutes.js` | Endpoints for product catalog CRUD | `app.js` | `productController.js`, `authMiddleware.js` |
| `backend/src/controllers/productController.js` | Product querying, keyword regex filters, admin mutations | `productRoutes.js` | `Product.js` |
| `backend/src/routes/cartRoutes.js` | Endpoints for cart item addition, update, removal, clear | `app.js` | `cartController.js`, `authMiddleware.js` |
| `backend/src/controllers/cartController.js` | Single-cart-per-user manager with item quantity adjustments | `cartRoutes.js` | `Cart.js`, `Product.js` |
| `backend/src/routes/orderRoutes.js` | Endpoints for order placement, history, fulfillment | `app.js` | `orderController.js`, `authMiddleware.js` |
| `backend/src/controllers/orderController.js` | Order creation, confirmation email trigger, status updater | `orderRoutes.js` | `Order.js`, `Product.js`, `sendEmail.js` |
| `backend/src/routes/userRoutes.js` | Endpoints for wishlist toggles and admin user moderation | `app.js` | `userController.js`, `authMiddleware.js` |
| `backend/src/controllers/userController.js` | Wishlist array modulations, user banning, deletion | `userRoutes.js` | `User.js` |
| `backend/src/routes/aiRoutes.js` | Endpoints for conversational proxy and chat history | `app.js` | `aiController.js`, `authMiddleware.js` |
| `backend/src/controllers/aiController.js` | Bridges client chat to Python LangGraph service via HTTP | `aiRoutes.js` | `ChatHistory.js`, external Python endpoint |
| `backend/src/utils/generateToken.js` | Signs 30-day JWTs and configures cross-site HTTP cookies | `authController.js` | `jsonwebtoken` |
| `backend/src/utils/sendEmail.js` | Sends transactional HTML emails via Nodemailer Gmail SMTP | `authController.js`, `orderController.js` | `nodemailer` |
| `backend/src/models/User.js` | Mongoose schema with bcrypt pre-save password hashing | Controllers, Middleware | `mongoose`, `bcryptjs` |
| `backend/src/models/Product.js` | Mongoose schema with stock, segments, ratings, descriptions | Controllers, Models | `mongoose` |
| `backend/src/models/Cart.js` | Mongoose schema enforcing one active cart per user ID | `cartController.js` | `mongoose` (References `User`, `Product`) |
| `backend/src/models/Order.js` | Mongoose schema capturing full snapshot of purchase details | `orderController.js` | `mongoose` (References `User`, `Product`) |
| `backend/src/models/ChatHistory.js` | Mongoose schema storing AI history with 7-day TTL index | `aiController.js` | `mongoose` (References `User`) |

---

### 3. Admin Panel (`admin/frontend/`)

| File Path | Role / Functionality | Imported By | Outbound Connections / Imports |
|---|---|---|---|
| `admin/frontend/src/main.jsx` | Admin React SPA entry point | HTML root | `React`, `ReactDOM`, `BrowserRouter`, `App.jsx` |
| `admin/frontend/src/App.jsx` | Admin authentication context, sidebar shell, route guards | `main.jsx` | Admin page components, `react-router-dom` |
| `admin/frontend/src/pages/AdminDashboard.jsx` | High-level metrics view with navigation cards | `App.jsx` | `Link` |
| `admin/frontend/src/pages/UserList.jsx` | User moderation table: view roles, ban/unban, delete | `App.jsx` | `fetch` to `/api/users`, `/api/users/:id/ban` |
| `admin/frontend/src/pages/ProductList.jsx` | Inventory data grid with delete and edit shortcuts | `App.jsx` | `fetch` to `/api/products`, `Link` |
| `admin/frontend/src/pages/ProductEdit.jsx` | Dual-purpose form for creating new products or updating | `App.jsx` | `fetch` to `/api/products/:id`, `useNavigate` |
| `admin/frontend/src/pages/OrderList.jsx` | Order tracking table with one-click "Mark Delivered" action | `App.jsx` | `fetch` to `/api/orders`, `/api/orders/:id/deliver` |

---

### 4. AI Microservice (`ai-service-python/`)

| File Path | Role / Functionality | Imported By | Outbound Connections / Imports |
|---|---|---|---|
| `ai-service-python/main.py` | FastAPI server exposing `/api/shopping/query` | ASGI runtime | `graph.py`, `state.py`, `fastapi` |
| `ai-service-python/config.py` | Environment variable loader (Groq key, model name, API URL) | Microservice nodes | `pydantic-settings`, `os` |
| `ai-service-python/state.py` | TypedDict state schema flowing through LangGraph nodes | `graph.py`, all nodes | `typing.TypedDict` |
| `ai-service-python/graph.py` | StateGraph workflow connecting memory, intent, tools, response | `main.py` | `langgraph`, all node modules |
| `ai-service-python/nodes/memory.py` | Normalizes and bounds conversation history | `graph.py` | `state.py` |
| `ai-service-python/nodes/intent.py` | Uses Llama 3.1 to classify user intent and extract entities | `graph.py` | `llm.py`, `config.py` |
| `ai-service-python/nodes/api_nodes.py` | Autonomous tool execution (product search, cart mutation) | `graph.py` | `backend_api.py`, `state.py` |
| `ai-service-python/nodes/response.py` | Generates conversational customer-facing answers | `graph.py` | `llm.py`, `state.py` |
| `ai-service-python/services/llm.py` | Singleton ChatGroq provider configured with Llama 3.1 | Node modules | `langchain_groq.ChatGroq` |
| `ai-service-python/services/backend_api.py` | Async HTTP client (`httpx`) interacting directly with Node backend | `api_nodes.py` | `httpx` |

---

## 🗄️ Database Models & Relationships

ElectroMart uses an interconnected MongoDB schema structure managed via Mongoose:

```mermaid
erDiagram
    USER ||--o{ ORDER : "places"
    USER ||--|| CART : "owns"
    USER ||--o{ CHAT_HISTORY : "converses"
    USER }o--o{ PRODUCT : "wishlists"
    CART ||--|{ CART_ITEM : "contains"
    PRODUCT ||--o{ CART_ITEM : "referenced_in"
    ORDER ||--|{ ORDER_ITEM : "contains"
    PRODUCT ||--o{ ORDER_ITEM : "referenced_in"

    USER {
        ObjectId _id PK
        string firstName
        string lastName
        string email UK
        string password "Hashed with bcrypt"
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
        string segment "Electronics | Audio | Wearables..."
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
        Array items
        Date updatedAt
    }

    ORDER {
        ObjectId _id PK
        ObjectId user FK
        Array orderItems
        Object shippingAddress
        string paymentMethod
        number itemsPrice
        number shippingPrice
        number taxPrice
        number totalPrice
        string status "Processing | Shipped | Delivered"
        boolean isDelivered
        Date deliveredAt
    }

    CHAT_HISTORY {
        ObjectId _id PK
        ObjectId user FK
        string role "user | assistant"
        string content
        Date createdAt "TTL: Expire after 7 days"
    }
```

---

## 💻 Local Development & Setup

### Prerequisites
- **Node.js:** v18.x or later
- **Python:** 3.10+ (for AI service)
- **MongoDB Atlas** database cluster or local MongoDB instance
- **Groq API Key** ([console.groq.com](https://console.groq.com))
- **Gmail Account with App Password** (for Nodemailer transactional emails)

### 1. Clone Project
```bash
git clone https://github.com/Ranveercode/ElectroMart.git
cd ElectroMart
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/electromart?retryWrites=true&w=majority
JWT_ACCESS_SECRET=your_super_secret_jwt_key_here
JWT_REFRESH_SECRET=your_super_secret_refresh_key_here
GROQ_API_KEY=gsk_your_groq_api_key_here
EMAIL_SERVICE=gmail
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_16_character_app_password
CLIENT_URL=http://localhost:5173
ADMIN_URL=http://localhost:5174
PYTHON_API_URL=http://localhost:8000
```
Start backend:
```bash
npm run dev
```

### 3. Customer Frontend Setup
```bash
cd ../frontend
npm install
npm run dev
```
Accessible at: `http://localhost:5173`

### 4. Admin Portal Setup
```bash
cd ../admin/frontend
npm install
npm run dev -- --port 5174
```
Accessible at: `http://localhost:5174`

### 5. Python AI Microservice (Optional for local AI shopping agent)
```bash
cd ../ai-service-python
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
# source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

---

## 🧑‍💻 Author & Contributions

**Ranveer Srivastava**
- GitHub: [@Ranveercode](https://github.com/Ranveercode)
- Email: ranveersrivastava.cs@gmail.com

---

## 📄 License
This project is licensed under the [MIT License](LICENSE).
