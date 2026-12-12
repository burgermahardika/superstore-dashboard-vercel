import { THEME_PALETTE, formatCurrency, formatInt } from "../utils/theme";

const ICONS = {
  clock: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </svg>
  ),
  box: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  ),
  wallet: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  ),
  trend: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  ),
};

export default function KpiGrid({ kpis }) {
  const isPosProfit = kpis.profit_margin >= 0;

  const cards = [
    {
      label: "Rata-rata Lead Time",
      value: `${kpis.avg_lead.toFixed(2)} hari`,
      badgeText: `Median ${kpis.median_lead.toFixed(0)} hr`,
      subText: `P90 ${kpis.p90_lead.toFixed(0)} hari`,
      icon: "clock",
      accent: THEME_PALETTE.accentGold,
      badgeCls: "badge-gold",
      progress: (kpis.avg_lead / 7.0) * 100,
    },
    {
      label: "Total Pengiriman",
      value: formatInt(kpis.total_shipments),
      badgeText: `${kpis.share_pct.toFixed(1)}% cakupan`,
      subText: `${formatInt(kpis.unique_orders)} order unik`,
      icon: "box",
      accent: THEME_PALETTE.accentBlue,
      badgeCls: "badge-blue",
      progress: kpis.share_pct,
    },
    {
      label: "Total Nilai Kiriman",
      value: formatCurrency(kpis.total_sales),
      badgeText: `${formatCurrency(kpis.avg_sales)} / item`,
      subText: "Rata-rata transaksi",
      icon: "wallet",
      accent: THEME_PALETTE.accentGold,
      badgeCls: "badge-gold",
      progress: kpis.sales_share_pct,
    },
    {
      label: "Total Profit",
      value: formatCurrency(kpis.total_profit),
      badgeText: `Margin ${kpis.profit_margin.toFixed(1)}%`,
      subText: "Terhadap total sales",
      icon: "trend",
      accent: isPosProfit ? THEME_PALETTE.accentEmerald : THEME_PALETTE.accentCoral,
      badgeCls: isPosProfit ? "badge-pos" : "badge-neg",
      progress: Math.min(100, Math.max(6, Math.abs(kpis.profit_margin) * 3)),
    },
  ];

  return (
    <section className="kpi-grid">
      {cards.map((card) => {
        const clamped = Math.max(5, Math.min(100, card.progress));
        return (
          <div className="kpi-card" key={card.label}>
            <div className="kpi-top">
              <div className="kpi-label">{card.label}</div>
              <div
                className="kpi-icon"
                style={{
                  color: card.accent,
                  backgroundColor: `${card.accent}1F`,
                  border: `1px solid ${card.accent}33`,
                }}
              >
                {ICONS[card.icon]}
              </div>
            </div>
            <div className="kpi-value">{card.value}</div>
            <div className="kpi-footer">
              <span className={`badge ${card.badgeCls}`}>{card.badgeText}</span>
              <span>{card.subText}</span>
            </div>
            <div className="kpi-bar-track">
              <div
                className="kpi-bar-fill"
                style={{
                  width: `${clamped.toFixed(1)}%`,
                  background: `linear-gradient(90deg, ${card.accent}, ${card.accent}BB)`,
                }}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}