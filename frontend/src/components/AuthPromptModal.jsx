import { useEffect } from "react";

export default function AuthPromptModal({
  isOpen,
  message,
  onClose,
  onSignIn,
  onSignUp,
}) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="auth-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="auth-modal-close"
          onClick={onClose}
          aria-label="Close popup"
        >
          ×
        </button>

        <div className="auth-modal-icon" aria-hidden="true">
          🔒
        </div>

        <h3 id="auth-modal-title" className="auth-modal-title">
          Sign in required
        </h3>

        <p className="auth-modal-message">
          {message ||
            "Please sign in or create an account first to add items to your cart and continue shopping."}
        </p>

        <div className="auth-modal-actions">
          <button
            type="button"
            className="primary-btn full-width"
            onClick={onSignIn}
          >
            Sign In
          </button>

          <button
            type="button"
            className="secondary-btn full-width"
            onClick={onSignUp}
          >
            Create Account
          </button>
        </div>

        <button
          type="button"
          className="auth-modal-dismiss"
          onClick={onClose}
        >
          Continue browsing products
        </button>
      </div>
    </div>
  );
}
