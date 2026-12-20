"use client";
import { useEffect, useState } from "react";

/** Minimal stroke icons (24px grid, 1.75 stroke) so the UI needs no icon font. */
const PATHS: Record<string, string> = {
  sun: "M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  moon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z",
  ambulance: "M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8.5 9.5v4M6.5 11.5h4",
  hospital: "M4 21V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v16M2 21h20M12 8v6M9 11h6",
  alert: "M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  heart: "M19.5 12.6 12 20l-7.5-7.4A5 5 0 1 1 12 6a5 5 0 1 1 7.5 6.6z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  x: "M6 6l12 12M18 6 6 18",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  file: "M14 3H6v18h12V7zM14 3v4h4M9 12h6M9 16h6",
  activity: "M3 12h4l3-8 4 16 3-8h4",
  map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
};

export function Icon({ name, size = 16, color = "currentColor" }: { name: keyof typeof PATHS | string; size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}

export function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    setTheme((document.documentElement.dataset.theme as "light" | "dark") ?? "light");
  }, []);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("gh-theme", next);
    setTheme(next);
  };
  return { theme, toggle };
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button className="icon-btn" onClick={toggle} title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      aria-label="Toggle colour theme">
      <Icon name={theme === "dark" ? "sun" : "moon"} />
    </button>
  );
}

export function Footer() {
  return (
    <div className="footer">
      Developed by Team <b>Code Titans</b>: Sujey, Gokul S V, Raghunath Balaji, Balaji · © 2026 Code Titans. All rights reserved.
    </div>
  );
}

/** Brand mark: a clock face on an emergency-red plate, with the first hour marked in road-sign yellow. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="7" fill="var(--brand)" />
      <circle cx="16" cy="16" r="10" fill="#fff" />
      <path d="M16 16V6a10 10 0 0 1 8.66 5z" fill="var(--sign)" />
      <path d="M16 16V9.5M16 16l4.2 2.4" stroke="#16140f" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="16" cy="16" r="1.7" fill="#16140f" />
    </svg>
  );
}
