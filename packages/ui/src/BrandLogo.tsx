import Image from "next/image";

type BrandLogoProps = {
  /** Display height in CSS pixels; width follows 875:459 aspect. */
  height?: number;
  priority?: boolean;
  className?: string;
};

/** Official wordmark — includes baked-in &lt; sandbox &gt; tagline. Do not add a second tagline. */
export function BrandLogo({
  height = 48,
  priority = false,
  className,
}: BrandLogoProps) {
  const width = Math.round(height * (875 / 459));
  return (
    <Image
      src="/brand/logo-buffr-sandbox.png"
      alt="buffr sandbox"
      width={width}
      height={height}
      priority={priority}
      className={className}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        maxWidth: "100%",
        objectFit: "contain",
        display: "block",
      }}
    />
  );
}
