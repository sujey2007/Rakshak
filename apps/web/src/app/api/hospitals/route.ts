import { NextResponse } from "next/server";
import { rank, type Severity } from "@/lib/routing";

export function GET(req: Request) {
  const u = new URL(req.url);
  const lat = Number(u.searchParams.get("lat"));
  const lon = Number(u.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon))
    return NextResponse.json({ error: "lat and lon are required" }, { status: 400 });
  return NextResponse.json(rank(lat, lon, (u.searchParams.get("severity") as Severity) ?? "critical"));
}
