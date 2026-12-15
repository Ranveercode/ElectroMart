import { useEffect, useMemo, useState } from "react";
import { Routes, Route, Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import ProductsPage from "./pages/Products";
import ProductDetailsPage from "./pages/ProductDetails";
import CartPage from "./pages/Cart";
import CheckoutPage from "./pages/Checkout";
import OrderSuccessPage from "./pages/OrderSuccess";
import OrderHistoryPage from "./pages/OrderHistory";
import LoginPage from "./pages/Login";
import SignupPage from "./pages/Signup";
import ProfilePage from "./pages/Profile";
import ForgotPasswordPage from "./pages/ForgotPassword";
import WishlistPage from "./pages/Wishlist";
import ProtectedRoute from "./components/ProtectedRoute";
import AuthPromptModal from "./components/AuthPromptModal";
import API, { authFetch, setToken, removeToken } from "./api";

import AIChatWidget from "./components/AIChatWidget";

function Navbar({ cartCount, isAuthenticated, currentUser }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/products" className="logo">
          ElectroMart
        </Link>

        <nav className="nav-links">
          <Link to="/products">Products</Link>

          {isAuthenticated ? (
            <>
              <Link to="/cart" className="cart-link">
                Cart
                <span className="cart-badge">{cartCount}</span>
              </Link>

              <Link to="/profile" className="outline-btn nav-btn">
                👤 Profile
              </Link>
              {currentUser?.role === "admin" && (
                <a href="https://electro-mart-6qle-beige.vercel.app" className="primary-btn nav-btn" style={{ background: "#d32f2f", color: "white" }}>
                  ⚙️ Admin Panel
                </a>
              )}

              <span className="user-chip">{currentUser?.name || "Customer"}</span>
            </>
          ) : (
            <>
              <Link to="/login" className="outline-btn nav-btn">
                Sign In
              </Link>
              <Link to="/signup" className="primary-btn nav-btn">
                Create Account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [cartItems, setCartItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [coupon, setCoupon] = useState(() =>
    JSON.parse(localStorage.getItem("electromart_coupon") || "null")
  );
  
  const [toast, setToast] = useState(null);
  const [authPrompt, setAuthPrompt] = useState({ open: false, message: "" });
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    localStorage.setItem("electromart_coupon", JSON.stringify(coupon));
  }, [coupon]);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await authFetch(`${API}/api/auth/me`);

        if (response.ok) {
          const userData = await response.json();
          setIsAuthenticated(true);
          setCurrentUser(userData);
          fetchUserData(); // Fetch cart, wishlist, orders
        } else {
          setIsAuthenticated(false);
          setCurrentUser(null);
          removeToken();
        }
      } catch (error) {
        console.error("Auth check failed:", error);
        setIsAuthenticated(false);
        setCurrentUser(null);
      } finally {
        setAuthLoading(false);
      }
    };

    checkAuth();
  }, []);

  const fetchUserData = async () => {
    console.log("🔄 fetchUserData called - refreshing cart, orders, wishlist...");
    try {
      const [cartRes, orderRes, wishlistRes] = await Promise.all([
        authFetch(`${API}/api/cart`, { cache: "no-store" }),
        authFetch(`${API}/api/orders/myorders`, { cache: "no-store" }),
        authFetch(`${API}/api/users/wishlist`, { cache: "no-store" })
      ]);
      
      if (cartRes.ok) {
        const cartData = await cartRes.json();
        const formattedCart = cartData?.items?.map(item => ({
          ...item.product,
          quantity: item.quantity
        })) || [];
        setCartItems(formattedCart);
      }
      
      if (orderRes.ok) {
        const orderData = await orderRes.json();
        setOrders(orderData);
      }

      if (wishlistRes.ok) {
        const wishlistData = await wishlistRes.json();
        setWishlistItems(wishlistData);
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
    }
  };

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2200);
  };

  const openAuthPrompt = (message) => {
    setAuthPrompt({ open: true, message });
  };

  const closeAuthPrompt = () => {
    setAuthPrompt({ open: false, message: "" });
  };

  const handleLogin = (userData) => {
    if (userData.token) setToken(userData.token);
    setIsAuthenticated(true);
    setCurrentUser(userData);
    fetchUserData();
    showToast("Logged in successfully");
  };

  const handleSignup = (userData) => {
    if (userData.token) setToken(userData.token);
    setIsAuthenticated(true);
    setCurrentUser(userData);
    fetchUserData();
    showToast("Account created successfully");
  };

  const handleLogout = async () => {
    try {
      await authFetch(`${API}/api/auth/logout`, { method: "POST" });
    } catch (error) {
      console.error("Logout failed:", error);
    }
    removeToken();
    setIsAuthenticated(false);
    setCurrentUser(null);
    setCartItems([]);
    setWishlistItems([]);
    setOrders([]);
    navigate("/login");
    showToast("Logged out", "error");
  };

  const handleUpdateProfile = (updatedUser) => {
    // Basic local state update for profile
    setCurrentUser(updatedUser);
    showToast("Profile updated successfully");
  };

  const addToCart = async (product) => {
    if (!isAuthenticated) {
      openAuthPrompt(
        `Please sign in or create an account first to add "${product.name}" to your cart.`
      );
      return;
    }

    try {
      const existing = cartItems.find((item) => item._id === product._id);
      const newQuantity = existing ? existing.quantity + 1 : 1;
      
      const response = await authFetch(`${API}/api/cart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product._id, quantity: newQuantity })
      });
      
      if (response.ok) {
        const cartData = await response.json();
        const formattedCart = cartData?.items?.map(item => ({
            ...item.product,
            quantity: item.quantity
        })) || [];
        setCartItems(formattedCart);
        showToast(`${product.name} added to cart`);
      } else {
        const errData = await response.json().catch(()=>({}));
        showToast(errData.message || "Failed to add to cart", "error");
      }
    } catch(err) {
      showToast("Network error adding to cart", "error");
    }
  };

  const addToWishlist = async (product) => {
    if (!isAuthenticated) {
      openAuthPrompt(
        `Please sign in or create an account first to save "${product.name}" to your wishlist.`
      );
      return;
    }

    try {
      const exists = wishlistItems.some((item) => item._id === product._id);
      if (exists) {
        showToast("Already in wishlist", "error");
        return;
      }
      const response = await authFetch(`${API}/api/users/wishlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product._id })
      });
      if (response.ok) {
         const wishlistData = await response.json();
         setWishlistItems(wishlistData);
         showToast(`${product.name} added to wishlist`);
      } else {
         const errData = await response.json().catch(()=>({}));
         showToast(errData.message || "Failed to add to wishlist", "error");
      }
    } catch(err) {
       showToast("Network error adding to wishlist", "error");
    }
  };

  const removeWishlist = async (id) => {
    try {
      const response = await authFetch(`${API}/api/users/wishlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: id })
      });
      if (response.ok) {
         const wishlistData = await response.json();
         setWishlistItems(wishlistData);
         showToast("Removed from wishlist", "error");
      }
    } catch(err) {
       showToast("Error removing from wishlist", "error");
    }
  };

  const increaseQuantity = async (id) => {
    const existing = cartItems.find((item) => item._id === id);
    if(!existing) return;
    try {
      const response = await authFetch(`${API}/api/cart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: id, quantity: existing.quantity + 1 })
      });
      if(response.ok){
        const cartData = await response.json();
        const formattedCart = cartData?.items?.map(item => ({
            ...item.product,
            quantity: item.quantity
        })) || [];
        setCartItems(formattedCart);
      }
    } catch(err){}
  };

  const decreaseQuantity = async (id) => {
    const existing = cartItems.find((item) => item._id === id);
    if(!existing) return;
    if(existing.quantity === 1) {
       return removeFromCart(id);
    }
    try {
      const response = await authFetch(`${API}/api/cart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: id, quantity: existing.quantity - 1 })
      });
      if(response.ok){
        const cartData = await response.json();
        const formattedCart = cartData?.items?.map(item => ({
            ...item.product,
            quantity: item.quantity
        })) || [];
        setCartItems(formattedCart);
      }
    } catch(err){}
  };

  const removeFromCart = async (id) => {
    try {
      const response = await authFetch(`${API}/api/cart/${id}`, {
        method: "DELETE"
      });
      if (response.ok) {
        const cartData = await response.json();
        const formattedCart = cartData?.items?.map(item => ({
            ...item.product,
            quantity: item.quantity
        })) || [];
        setCartItems(formattedCart);
        showToast("Item removed from cart", "error");
      }
    } catch(err){}
  };

  const applyCoupon = (code) => {
    const normalized = code.trim().toUpperCase();

    if (normalized === "SAVE10") {
      setCoupon({ code: "SAVE10", type: "percent", value: 10 });
      showToast("Coupon SAVE10 applied");
      return;
    }

    if (normalized === "FLAT50") {
      setCoupon({ code: "FLAT50", type: "flat", value: 50 });
      showToast("Coupon FLAT50 applied");
      return;
    }

    showToast("Invalid coupon code", "error");
  };

  const removeCoupon = () => {
    setCoupon(null);
    showToast("Coupon removed", "error");
  };

  const placeOrder = async (billingDetails, paymentMethod) => {
    const subtotalValue = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
    const shippingValue = cartItems.length > 0 ? 25 : 0;
    const taxValue = cartItems.length > 0 ? Math.round(subtotalValue * 0.08) : 0;
    const discountValue = coupon?.type === "percent" ? Math.round((subtotalValue * coupon.value) / 100) : coupon?.type === "flat" ? coupon.value : 0;
    const totalValue = Math.max(subtotalValue + shippingValue + taxValue - discountValue, 0);

    const orderPayload = {
      orderItems: cartItems.map(item => ({
          name: item.name,
          qty: item.quantity,
          image: item.image,
          price: item.price,
          product: item._id
      })),
      shippingAddress: {
          address: billingDetails.address,
          city: billingDetails.city,
          postalCode: billingDetails.zipCode,
          country: billingDetails.country,
          phone: billingDetails.phone
      },
      paymentMethod: paymentMethod,
      itemsPrice: subtotalValue,
      taxPrice: taxValue,
      shippingPrice: shippingValue,
      totalPrice: totalValue,
      discount: discountValue,
      couponCode: coupon?.code || null
    };

    try {
       const response = await authFetch(`${API}/api/orders`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(orderPayload)
       });

       if(response.ok) {
          const newOrder = await response.json();
          setOrders(prev => [newOrder, ...prev]);
          
          await authFetch(`${API}/api/cart/clear`, {
             method: "DELETE"
          });
          setCartItems([]);
          setCoupon(null);

          navigate("/order-success", {
            state: {
              orderSuccess: {
                fullName: billingDetails.fullName,
                orderId: newOrder._id || newOrder.id || `ORD-${Date.now().toString().slice(-6)}`,
                orderedAt: new Date().toLocaleString(),
                paymentMethod,
              },
            },
          });
       } else {
          showToast("Failed to place order", "error");
       }
    } catch (err) {
       showToast("Failed to place order", "error");
    }
  };

  const cartCount = useMemo(() => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  }, [cartItems]);

  const subtotal = useMemo(() => {
    return cartItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );
  }, [cartItems]);

  const shipping = cartItems.length > 0 ? 25 : 0;
  const tax = cartItems.length > 0 ? Math.round(subtotal * 0.08) : 0;

  const discount = useMemo(() => {
    if (!coupon) return 0;
    if (coupon.type === "percent") {
      return Math.round((subtotal * coupon.value) / 100);
    }
    return coupon.value;
  }, [coupon, subtotal]);

  const totalPrice = Math.max(subtotal + shipping + tax - discount, 0);

  if (authLoading) {
    return <div style={{ padding: "40px", textAlign: "center" }}>Loading...</div>;
  }

  return (
    <>
      <Navbar
        cartCount={cartCount}
        isAuthenticated={isAuthenticated}
        currentUser={currentUser}
      />

      {toast && (
        <div className={`toast-popup ${toast.type === "error" ? "error" : ""}`}>
          {toast.message}
        </div>
      )}

      <Routes>
        <Route
          path="/"
          element={<Navigate to="/products" replace />}
        />

        <Route
          path="/login"
          element={<LoginPage isAuthenticated={isAuthenticated} onLogin={handleLogin} />}
        />

        <Route
          path="/signup"
          element={<SignupPage isAuthenticated={isAuthenticated} onSignup={handleSignup} />}
        />

        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        <Route
          path="/products"
          element={
            <ProductsPage
              onAddToCart={addToCart}
              onAddToWishlist={addToWishlist}
            />
          }
        />

        <Route
          path="/products/:id"
          element={
            <ProductDetailsPage
              onAddToCart={addToCart}
              onAddToWishlist={addToWishlist}
            />
          }
        />

        <Route
          path="/wishlist"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <WishlistPage
                wishlistItems={wishlistItems}
                onAddToCart={addToCart}
                onRemoveWishlist={removeWishlist}
              />
            </ProtectedRoute>
          }
        />

        <Route
          path="/cart"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <CartPage
                cartItems={cartItems}
                onIncrease={increaseQuantity}
                onDecrease={decreaseQuantity}
                onRemove={removeFromCart}
                subtotal={subtotal}
                shipping={shipping}
                tax={tax}
                totalPrice={totalPrice}
                coupon={coupon}
                discount={discount}
                onApplyCoupon={applyCoupon}
                onRemoveCoupon={removeCoupon}
              />
            </ProtectedRoute>
          }
        />

        <Route
          path="/checkout"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <CheckoutPage
                cartItems={cartItems}
                subtotal={subtotal}
                shipping={shipping}
                tax={tax}
                totalPrice={totalPrice}
                onPlaceOrder={placeOrder}
              />
            </ProtectedRoute>
          }
        />

        <Route
          path="/order-success"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <OrderSuccessPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/orders"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <OrderHistoryPage orders={orders} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <ProfilePage
                currentUser={currentUser}
                onUpdateProfile={handleUpdateProfile}
                onLogout={handleLogout}
              />
            </ProtectedRoute>
          }
        />



        <Route
          path="*"
          element={<Navigate to="/products" replace />}
        />
      </Routes>

      <AuthPromptModal
        isOpen={authPrompt.open}
        message={authPrompt.message}
        onClose={closeAuthPrompt}
        onSignIn={() => {
          closeAuthPrompt();
          navigate("/login", { state: { from: location.pathname } });
        }}
        onSignUp={() => {
          closeAuthPrompt();
          navigate("/signup", { state: { from: location.pathname } });
        }}
      />

      <AIChatWidget
        currentUser={currentUser}
        isAuthenticated={isAuthenticated}
        onRequireAuth={openAuthPrompt}
        onCartUpdated={fetchUserData}
      />
    </>
  );
}

export default App;