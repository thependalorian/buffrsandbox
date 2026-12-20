import type { CSSProperties } from "react";
import Link from "next/link";

type BrandLockupProps = {
  theme?: "light" | "dark";
  /** Wordmark image height in CSS pixels (header 40, footer 32). */
  height?: number;
  href?: string;
  label?: string;
  text?: string;
};

/** Parent wordmark plus the product name as live text. Styles: brand/lockup.css. */
export function BrandLockup({
  theme = "light",
  height = 40,
  href,
  label = "Buffr Sandbox",
  text = "Sandbox",
}: BrandLockupProps) {
  const className = `buffr-lockup${theme === "dark" ? " buffr-lockup-dark" : ""}`;
  const style = { "--lockup-h": `${height}px` } as CSSProperties;
  const content = (
    <>
      <img
        src={theme === "dark" ? "/brand/buffr-wordmark-reversed.png" : "/brand/buffr-wordmark.png"}
        alt=""
        width={630}
        height={227}
      />
      <span className="buffr-lockup-text">{text}</span>
    </>
  );
  return href ? (
    <Link href={href} className={className} style={style} aria-label={label}>
      {content}
    </Link>
  ) : (
    <span className={className} style={style} role="img" aria-label={label}>
      {content}
    </span>
  );
}
