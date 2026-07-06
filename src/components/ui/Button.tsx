import type {
  ButtonHTMLAttributes,
  AnchorHTMLAttributes,
  ReactNode,
} from "react";
import Link from "next/link";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

type LinkButtonProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
};

function classNameFor(variant: ButtonProps["variant"], className?: string) {
  return ["button", `button-${variant ?? "primary"}`, className]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonProps) {
  return <button className={classNameFor(variant, className)} {...props} />;
}

export function LinkButton({
  className,
  variant = "primary",
  href,
  children,
  ...props
}: LinkButtonProps) {
  return (
    <Link href={href} className={classNameFor(variant, className)} {...props}>
      {children}
    </Link>
  );
}
