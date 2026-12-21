import { ImageResponse } from "next/og";

export const alt = "Spanrail UI: your agent proposes, a human calls the cue";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Same ring-and-dial gate the home page flies through. Satori needs flex on every multi-child box and cannot
// mix backgroundColor with a gradient shorthand, so the ground is a plain color and the glow is its own layer.
const TICKS = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71];

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", backgroundColor: "#050b0f", position: "relative" }}>
        <div
          style={{
            position: "absolute",
            right: -100,
            top: 15,
            width: 600,
            height: 600,
            display: "flex",
            backgroundImage: "radial-gradient(circle closest-side, rgba(242,153,74,0) 62%, rgba(242,153,74,0.14) 86%, rgba(242,153,74,0) 100%)",
          }}
        >
          <svg width="600" height="600" viewBox="0 0 600 600">
            <circle cx="300" cy="300" r="214" fill="none" stroke="#f2994a" strokeWidth="9" />
            <circle cx="300" cy="300" r="168" fill="none" stroke="#1b2d37" strokeWidth="2" />
            <g stroke="#f2994a" strokeWidth="4">
              {TICKS.map((i) => {
                const a = (i / 72) * Math.PI * 2;
                const big = i % 6 === 0;
                return <line key={i} x1={300 + Math.cos(a) * 236} y1={300 + Math.sin(a) * 236} x2={300 + Math.cos(a) * (big ? 288 : 266)} y2={300 + Math.sin(a) * (big ? 288 : 266)} />;
              })}
            </g>
            <g stroke="#3a5260" strokeWidth="6">
              <line x1="274" y1="330" x2="226" y2="600" />
              <line x1="326" y1="330" x2="374" y2="600" />
            </g>
          </svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 64px", width: 760, height: "100%" }}>
          <div style={{ display: "flex", color: "#4cc0e6", fontSize: 30, letterSpacing: 2 }}>SPANRAIL UI</div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 24, color: "#f0f5f7", fontSize: 62, fontWeight: 800, lineHeight: 1.02, letterSpacing: -1 }}>
            <div style={{ display: "flex" }}>Your agent proposes.</div>
            <div style={{ display: "flex" }}>A human calls the cue.</div>
          </div>
          <div style={{ display: "flex", marginTop: 32, color: "#93a6b1", fontSize: 28, lineHeight: 1.35 }}>
            Eight accessible AI-governance components for shadcn, and an MCP server that validates what agents write.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
