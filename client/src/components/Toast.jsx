import { useEffect } from "react";

export default function Toast({ notice, onClose }) {
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => onClose(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [notice, onClose]);

  return (
    <div role="status" aria-atomic="true">
      {notice && <span className="toast">{notice.text}</span>}
    </div>
  );
}
