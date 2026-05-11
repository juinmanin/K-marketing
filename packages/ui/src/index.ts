import { createElement, type ButtonHTMLAttributes } from "react";

// Shared UI entrypoint. Keep this file JSX-free because it is published as .ts.
export function Button({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return createElement("button", props, children);
}
