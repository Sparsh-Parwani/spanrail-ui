"use client";

import { useState } from "react";
import { AutonomySlider } from "@/registry/spanrail/autonomy-slider/autonomy-slider";

export default function AutonomyDemo() {
  const [v, setV] = useState(45);
  return <AutonomySlider label="Agent autonomy" value={v} onValueChange={setV} />;
}
