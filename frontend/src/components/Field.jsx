import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "./Icons.jsx";

// One input box with a label and an icon on the left.
// If type="password", it also shows the little eye button.
export default function Field({ label, icon, type = "text", value, onChange, placeholder }) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="field">
      <label>{label}</label>
      <div className="input-wrap">
        <span className="input-icon">{icon}</span>
        <input
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required
        />
        {isPassword && (
          <button type="button" className="eye" onClick={() => setShow(!show)} aria-label="Show or hide password">
            {show ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )}
      </div>
    </div>
  );
}
