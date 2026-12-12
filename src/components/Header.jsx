export default function Header({ yearMin, yearMax }) {
  const periodText = yearMin && yearMax ? `${yearMin}–${yearMax}` : "Memuat...";

  return (
    <header className="app-shell-header">
      <div className="brand-wrap">
        <div className="brand-mark">
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#111215"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
          </svg>
        </div>
        <div>
          <h1 className="app-title">Dashboard Logistik Superstore</h1>
          <div className="app-sub">
            Lead Time Pengiriman &amp; Distribusi &middot; Periode {periodText}
          </div>
        </div>
      </div>

      <div className="header-meta">
        <div className="meta-chip">
          <span className="live-dot" />
          Supabase PostgreSQL
        </div>
        <div className="meta-chip">Kelompok 4 - Visdat</div>
      </div>
    </header>
  );
}