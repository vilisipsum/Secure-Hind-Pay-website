import Image, { type ImageProps } from "next/image";
import type { Time } from "./useScene";

type Props = Pick<ImageProps, "alt" | "className" | "style" | "loading" | "fetchPriority"> & {
  view: Time | "before";
};

// Reuse each encoding in the hero, roof comparison and viewer so mobile devices
// never need to download the full desktop picture after scrolling.
export function RooftopImage({ view, alt, ...image }: Props) {
  const mobile = view === "solar-house" ? "solar" : view;
  return (
    <picture>
      <source type="image/avif" media="(max-width: 760px)" srcSet={`/images/${mobile}-mobile.avif`} />
      <Image fill unoptimized src={`/images/${view}.webp`} alt={alt} {...image} />
    </picture>
  );
}
