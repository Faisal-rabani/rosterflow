"use client";

import { useState } from "react";

export function PasswordField({ signup, invalid }: { signup: boolean; invalid: boolean }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="auth-field">
      <label htmlFor="auth-password">Password</label>
      <div className="auth-password">
        <input id="auth-password" name="password" type={visible ? "text" : "password"}
          autoComplete={signup ? "new-password" : "current-password"}
          minLength={signup ? 12 : undefined} maxLength={256} required
          aria-invalid={invalid || undefined}
          aria-describedby={signup ? "password-hint" : undefined}
        />
        <button type="button" aria-controls="auth-password"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Hide password" : "Show password"}
        >{visible ? "Hide" : "Show"}</button>
      </div>
      {signup && <small id="password-hint">Use at least 12 characters.</small>}
    </div>
  );
}
