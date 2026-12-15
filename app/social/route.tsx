import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pages, brand } from "@/config/site";
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("path") || "/";
  const heading = Object.hasOwn(pages, key) ? pages[key][0] : pages["/"][0];
  const file = await readFile(path.join(process.cwd(), "public", "images", "solar-house.webp"));
  const png = await (await import("sharp")).default(file).resize(1200, 630).jpeg().toBuffer();
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        backgroundImage: "url(data:image/jpeg;base64," + png.toString("base64") + ")",
        backgroundSize: "cover",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          backgroundImage: "linear-gradient(90deg,#04132e 2%,rgba(4,19,46,0.86) 38%,transparent 85%)",
          padding: "76px",
        }}
      >
        <div style={{ fontSize: 36, color: "#ffc23b", fontWeight: 700 }}>{brand}</div>
        <div
          style={{
            fontSize: 76,
            fontWeight: 700,
            color: "white",
            maxWidth: 710,
            marginTop: 20,
            lineHeight: 1.08,
          }}
        >
          {heading}
        </div>
      </div>
    </div>,
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
