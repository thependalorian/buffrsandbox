import type { CSSProperties } from "react";
import Image from "next/image";

type BrandLogoProps = {
  /** Wordmark image height in CSS pixels; width follows 630:227. */
  height?: number;
  theme?: "light" | "dark";
  priority?: boolean;
  /** Product name shown as live text under the wordmark. */
  text?: string;
  className?: string;
};

/** Parent wordmark plus the product name as live text (brand/README.md). Styles: brand/lockup.css. The caller supplies the accessible name on the wrapping link. */
export function BrandLogo({
  height = 40,
  theme = "light",
  priority = false,
  text = "Sandbox",
  className,
}: BrandLogoProps) {
  const dark = theme === "dark";
  const style = { "--lockup-h": `${height}px` } as CSSProperties;
  return (
    <span
      className={`buffr-lockup${dark ? " buffr-lockup-dark" : ""}${className ? ` ${className}` : ""}`}
      style={style}
    >
      <Image
        src={dark ? "/brand/buffr-wordmark-reversed.png" : "/brand/buffr-wordmark.png"}
        alt=""
        width={630}
        height={227}
        priority={priority}
        unoptimized
      />
      <span className="buffr-lockup-text">{text}</span>
    </span>
  );
}
