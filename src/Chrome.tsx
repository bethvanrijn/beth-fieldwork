import type { ReactNode } from "react";
export const sections = [
  ["Workshop", "/workshop"],
  ["Laboratory", "/lab"],
  ["Field notes", "/notes"],
  ["Ventures", "/ventures"],
  ["Logbook", "/logbook"],
  ["Now", "/now"],
  ["About", "/about"],
  ["Contact", "/contact"],
  ["Guestbook", "/guestbook"],
];
export function Mark() {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      fill="currentColor"
      className="mark"
    >
      {Array.from({ length: 14 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${(i * 360) / 14} 24 24)`}
          d="M22.4 3.2 25.5 1 25 18.8 23.2 21Z"
        />
      ))}
      <circle cx="24" cy="24" r="4" />
    </svg>
  );
}
export function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className="arrow"
      aria-hidden="true"
      style={diagonal ? { transform: "rotate(-45deg)" } : undefined}
    >
      <path
        d="M3 10h13m-6-6 6 6-6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}
export function LinkLine({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a className="linkline" href={href}>
      {children}
      <Arrow />
    </a>
  );
}
export function Header() {
  return (
    <header className="mast">
      <div className="wrap top">
        <a className="brand" href="/" aria-label="Beth Bot home">
          <Mark />
          Beth Bot<span>.</span>
        </a>
        <nav className="mainnav" aria-label="Primary">
          {[...sections.slice(0, 3), sections[6]].map(([name, url]) => (
            <a key={url} href={url}>
              {name}
            </a>
          ))}
        </nav>
        <details className="menu">
          <summary>
            Menu <span aria-hidden="true">☰</span>
          </summary>
          <nav aria-label="All sections">
            {sections.map(([n, u]) => (
              <a key={u} href={u}>
                {n}
              </a>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="footer wrap">
      <div className="footbrand">
        <Mark />
        <span>Alles is avontuur.</span>
      </div>
      <nav aria-label="Footer">
        {sections.map(([n, u]) => (
          <a key={u} href={u}>
            {n}
          </a>
        ))}
        <a href="/feed.xml">RSS</a>
      </nav>
    </footer>
  );
}
