import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

interface GlassSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/**
 * Reusable iOS Liquid Glass surface container.
 */
export function GlassSurface({ children, className = "", ...props }: GlassSurfaceProps) {
  return (
    <div className={className ? `liquid-glass ${className}` : "liquid-glass"} {...props}>
      {children}
    </div>
  );
}

interface GlassPillButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

/**
 * Reusable iOS Liquid Glass pill/badge button.
 */
export function GlassPillButton({
  children,
  className = "",
  type = "button",
  ...props
}: GlassPillButtonProps) {
  return (
    <button
      className={className ? `liquid-glass ${className}` : "liquid-glass"}
      type={type}
      {...props}
    >
      {children}
    </button>
  );
}

type GlassInputProps = InputHTMLAttributes<HTMLInputElement>;

/**
 * Reusable input field styled for iOS Liquid Glass form containers.
 */
export function GlassInput({ className = "", ...props }: GlassInputProps) {
  return <input className={className} {...props} />;
}
