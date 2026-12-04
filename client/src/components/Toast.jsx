import { useEffect } from "react";

export default function Toast({ message, isError, onClose }) {
  useEffect(() => {
    if (message) {
      const timer = setTimeout(onClose, 4500);
      return () => clearTimeout(timer);
    }
  }, [message, onClose]);

  if (!message) return null;

  return (
    <div className={`toast ${isError ? "err" : ""}`} style={{ display: "block" }}>
      {message}
    </div>
  );
}