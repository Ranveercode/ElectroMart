import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";

function SignupPage({ isAuthenticated, onSignup }) {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/products";

  const [step, setStep] = useState("register"); // 'register' or 'verify'
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    otp: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/products" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.fullName.trim() ||
      !formData.email.trim() ||
      !formData.password.trim()
    ) {
      setError("Please fill in all fields");
      return;
    }

    // Split full name into first and last name for the backend
    const nameParts = formData.fullName.trim().split(" ");
    const firstName = nameParts[0];
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : " ";

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`https://electro-mart-qalg.vercel.app/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName,
          lastName,
          email: formData.email,
          password: formData.password,
        }),
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create account");
      }

      // Success, move to OTP verification step
      setStep("verify");
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();

    if (!formData.otp.trim()) {
      setError("Please enter the 6-digit OTP");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`https://electro-mart-qalg.vercel.app/api/auth/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          otp: formData.otp,
        }),
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invalid OTP");
      }

      onSignup({
        name: `${data.firstName} ${data.lastName}`,
        email: data.email,
        role: data.role,
        token: data.token,
      });

      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-section auth-page">
      <div className="auth-card">
        {step === "register" ? (
          <>
            <div className="auth-head">
              <p className="auth-eyebrow">Create account</p>
              <h2>Join ElectroMart</h2>
              <p className="light-text">
                Sign up first to access products, cart, and orders.
              </p>
            </div>

            <form className="auth-form" onSubmit={handleRegisterSubmit}>
              <div className="form-group">
                <label htmlFor="signupName">Full Name</label>
                <input
                  id="signupName"
                  type="text"
                  name="fullName"
                  className="input-control"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                />
              </div>

              <div className="form-group">
                <label htmlFor="signupEmail">Email</label>
                <input
                  id="signupEmail"
                  type="email"
                  name="email"
                  className="input-control"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                />
              </div>

              <div className="form-group" style={{ position: "relative" }}>
                <label htmlFor="signupPassword">Password</label>
                <input
                  id="signupPassword"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  className="input-control"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  style={{ paddingRight: "40px" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "35px",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "1.2rem",
                    opacity: 0.7
                  }}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "👁️‍🗨️" : "👁️"}
                </button>
              </div>

              {error ? <p className="auth-error">{error}</p> : null}

              <button type="submit" className="confirm-btn auth-btn" disabled={loading}>
                {loading ? "Sending Verification Code..." : "Create Account"}
              </button>
            </form>

            <p className="auth-switch">
              Already have an account?{" "}
              <Link to="/login" className="auth-link">
                Login
              </Link>
            </p>
          </>
        ) : (
          <>
            <div className="auth-head">
              <p className="auth-eyebrow">Verify Email</p>
              <h2>Enter OTP</h2>
              <p className="light-text">
                We've sent a 6-digit code to <strong>{formData.email}</strong>. Please enter it below to activate your account.
              </p>
            </div>

            <form className="auth-form" onSubmit={handleVerifySubmit}>
              <div className="form-group">
                <label htmlFor="otp">Verification Code</label>
                <input
                  id="otp"
                  type="text"
                  name="otp"
                  className="input-control"
                  value={formData.otp}
                  onChange={handleChange}
                  placeholder="123456"
                  maxLength={6}
                  style={{ textAlign: "center", fontSize: "24px", letterSpacing: "10px" }}
                />
              </div>

              {error ? <p className="auth-error">{error}</p> : null}

              <button type="submit" className="confirm-btn auth-btn" disabled={loading}>
                {loading ? "Verifying..." : "Verify Account"}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}

export default SignupPage;