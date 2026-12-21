import { ImageResponse } from "next/og";

export const alt = "Openrise - Build Useful Tools. Empower Open Source.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          background: "#242423",
          color: "#fcf7f8",
          border: "2px solid rgba(249, 233, 0, 0.35)",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "18px",
          }}
        >
          <div
            style={{
              width: "44px",
              height: "3px",
              background: "#f9e900",
            }}
          />
          <span
            style={{
              fontSize: "20px",
              letterSpacing: "0.28em",
              color: "#f9e900",
              textTransform: "uppercase",
              fontWeight: 700,
            }}
          >
            Open Source Collective
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "76px",
              lineHeight: 1.05,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Build Useful Tools.</span>
            <span style={{ display: "flex", gap: "18px" }}>
              <span style={{ color: "#f9e900" }}>Empower</span>
              <span>Open Source.</span>
            </span>
          </div>
          <p
            style={{
              fontSize: "28px",
              lineHeight: 1.4,
              color: "#c5cdc8",
              margin: 0,
              maxWidth: "780px",
            }}
          >
            Open-source applications, developer utilities, and MCP servers built in the open.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(252, 247, 248, 0.16)",
            paddingTop: "28px",
          }}
        >
          <span
            style={{
              fontSize: "30px",
              fontWeight: 800,
              letterSpacing: "0.06em",
            }}
          >
            OPENRISE
          </span>
          <span
            style={{
              fontSize: "24px",
              color: "#f9e900",
              letterSpacing: "0.08em",
            }}
          >
            openrise.tech
          </span>
        </div>
      </div>
    ),
    size
  );
}
