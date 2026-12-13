import type { ComponentProps } from "react";
export function Field({
  label,
  error,
  ...input
}: ComponentProps<"input"> & { label: string; error?: string }) {
  return (
    <div className="field">
      <label htmlFor={input.id}>{label}</label>
      <div className="control">
        <input
          {...input}
          aria-invalid={!!error}
          aria-describedby={error ? input.id + "-error" : undefined}
        />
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
