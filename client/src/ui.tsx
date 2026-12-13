import { useState } from "react";
import type { ComponentProps } from "react";
export function Field({
  label,
  error,
  ...input
}: ComponentProps<"input"> & { label: string; error?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label htmlFor={input.id}>{label}</label>
      <div className="control">
        <input
          {...input}
          type={visible ? "text" : input.type}
          aria-invalid={!!error}
          aria-describedby={error ? input.id + "-error" : undefined}
        />
        {input.type === "password" && (
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {error && (
        <p id={input.id + "-error"} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
export function Button(props: ComponentProps<"button">) {
  return <button className="primary" {...props} />;
}
