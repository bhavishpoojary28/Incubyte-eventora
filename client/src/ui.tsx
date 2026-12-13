import { useState, type ComponentProps } from "react";
const paths = {
  email: "M3 5h18v14H3z M3 6l9 7 9-7",
  password: "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3",
  name: "M4 21a8 7 0 0 1 16 0 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  eye: "M2 12Q12 -3 22 12Q12 27 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  arrow: "M4 12h16m-6-6 6 6-6 6",
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Brand() {
  return (
    <div className="brand flex items-center gap-2">
      <svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true">
        <g transform="rotate(-14 20 20)">
          <path
            fill="#5143e7"
            d="M7 6h26q4 0 4 4v6a4 4 0 0 0 0 8v6q0 4-4 4H7q-4 0-4-4v-6a4 4 0 0 0 0-8v-6q0-4 4-4"
          />
          <path
            stroke="white"
            strokeWidth="3.3"
            strokeLinecap="round"
            d="M14 14h12M14 20h9M14 26h12"
          />
        </g>
      </svg>
      Eventora
    </div>
  );
}
export function Field({
  label,
  error,
  ...input
}: ComponentProps<"input"> & { label: string; error?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label htmlFor={input.id}>{label}</label>
      <div className="control flex items-center gap-3">
        <Icon
          name={
            input.type === "password"
              ? "password"
              : input.type === "email"
                ? "email"
                : "name"
          }
        />
        <input
          {...input}
          type={visible ? "text" : input.type}
          aria-invalid={!!error}
          aria-describedby={error ? input.id + "-error" : undefined}
        />
        {input.type === "password" && (
          <button
            className="eye"
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}
          >
            <Icon name="eye" />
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
export function Button({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      className="primary flex items-center justify-center gap-3"
      {...props}
    >
      {children}
      {!props.disabled && <Icon name="arrow" />}
    </button>
  );
}
