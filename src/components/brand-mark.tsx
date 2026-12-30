"use client";

import { OffdueLogoMark } from "./brand/offdue-logo";

/**
 * Compatibility wrapper rendering the final original sculpted "od" Offdue monogram.
 */
export function BrandMark({
  size = 34,
  animateOnMount = false,
}: {
  size?: number;
  animateOnMount?: boolean;
}) {
  return <OffdueLogoMark size={size} animateOnce={animateOnMount} />;
}
