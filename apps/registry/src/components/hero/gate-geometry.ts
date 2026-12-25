/** Node-and-edge mesh of an arched gate: a thick frame and two door leaves, built the way the Spanrail brain was. */

type Part = "frame" | "left" | "right";
export interface GateNode {
  x: number;
  y: number;
  z: number;
  part: Part;
}
interface GateMesh {
  nodes: GateNode[];
  edges: [number, number][];
  /** Edges that carry a travelling pulse: [edge index, speed, phase]. */
  signals: [number, number, number][];
}

/** Half width and springing height of the arch, floor height, and where the door hinges sit. */
const R = 1;
const SPRING = 0.3;
const FLOOR = -1.15;
export const HINGE = 0.84;

export function buildGate(count: number): GateMesh {
  let seed = 1337;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const nodes: GateNode[] = [];

  // Frame: points scattered around the centreline that runs up one pillar, over the arch and down the other.
  const pillar = SPRING - FLOOR;
  const arc = Math.PI * R;
  const length = pillar * 2 + arc;
  const frame = Math.round(count * 0.56);
  for (let i = 0; i < frame; i++) {
    const s = ((i + rand() * 0.8) / frame) * length;
    let x = -R;
    let y = FLOOR + s;
    let nx = 1;
    let ny = 0;
    if (s > pillar && s <= pillar + arc) {
      const a = Math.PI - (s - pillar) / R;
      nx = Math.cos(a);
      ny = Math.sin(a);
      x = nx * R;
      y = SPRING + ny * R;
    } else if (s > pillar + arc) {
      x = R;
      y = SPRING - (s - pillar - arc);
    }
    const a = rand() * Math.PI * 2;
    const r = 0.07 + rand() * 0.07;
    nodes.push({ x: x + nx * Math.cos(a) * r, y: y + ny * Math.cos(a) * r, z: Math.sin(a) * r * 1.6, part: "frame" });
  }

  // Doors: two flat leaves filling the opening, their tops following the arch.
  const door = count - frame;
  for (let i = 0; i < door; i++) {
    const part: Part = i % 2 ? "right" : "left";
    const u = 0.03 + rand() * (HINGE - 0.03);
    const top = SPRING + Math.sqrt(HINGE * HINGE - u * u);
    nodes.push({ x: part === "left" ? -u : u, y: FLOOR + rand() * (top - FLOOR), z: (rand() - 0.5) * 0.07, part });
  }

  // Link each node to up to three near neighbours of the same part.
  const edges: [number, number][] = [];
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i]!;
    let links = 0;
    for (let j = i + 1; j < nodes.length && links < 3; j++) {
      const b = nodes[j]!;
      if (a.part !== b.part) continue;
      const d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
      if (d < 0.07 && d > 0.004) {
        edges.push([i, j]);
        links++;
      }
    }
  }

  const signals: GateMesh["signals"] = [];
  const n = Math.min(36, edges.length);
  for (let k = 0; k < n; k++) signals.push([Math.floor((k / n) * edges.length), 0.42 + rand() * 0.65, rand()]);
  return { nodes, edges, signals };
}
