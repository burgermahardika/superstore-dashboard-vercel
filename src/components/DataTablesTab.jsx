import { formatCurrency, formatInt } from "../utils/theme";

export default function DataTablesTab({ tables }) {
  return (
    <div className="row-tables">
      {/* Kiri: Peringkat per State */}
      <div className="glass-card">
        <div className="card-head">
          <div>
            <h2 className="card-title">Peringkat Lead Time per State</h2>
            <div className="card-sub">Diurutkan dari rata-rata durasi kirim terlama</div>
          </div>
        </div>

        <div className="table-wrap" style={{ maxHeight: 460 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Region</th>
                <th>State</th>
                <th className="num-col">Kiriman</th>
                <th>Avg Lead Time (Hari)</th>
                <th className="num-col">Sales</th>
                <th className="num-col">Profit</th>
              </tr>
            </thead>
            <tbody>
              {tables.state_table.map((row) => {
                const pct = Math.min(100, Math.max(4, (row.avg_lead / 7.0) * 100));
                return (
                  <tr key={`${row.region}-${row.state}`}>
                    <td>{row.region}</td>
                    <td>{row.state}</td>
                    <td className="num-col">{formatInt(row.shipments)}</td>
                    <td>
                      <div className="lead-progress-cell">
                        <div className="lead-progress-track">
                          <div className="lead-progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <span>{row.avg_lead.toFixed(2)} hr</span>
                      </div>
                    </td>
                    <td className="num-col">{formatCurrency(row.sales)}</td>
                    <td className={`num-col ${row.profit < 0 ? "profit-neg" : "profit-pos"}`}>
                      {formatCurrency(row.profit)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Kanan: Ringkasan Moda + Sampel Terbaru */}
      <div className="glass-card">
        <div className="card-head">
          <div>
            <h2 className="card-title">Ringkasan SLA per Moda Pengiriman</h2>
            <div className="card-sub">Perbandingan rata-rata, median, dan kontribusi finansial</div>
          </div>
        </div>

        <div className="table-wrap" style={{ marginBottom: 20 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Moda</th>
                <th className="num-col">Kiriman</th>
                <th className="num-col">Avg (Hr)</th>
                <th className="num-col">Median</th>
                <th className="num-col">Sales</th>
                <th className="num-col">Profit</th>
              </tr>
            </thead>
            <tbody>
              {tables.mode_table.map((row) => (
                <tr key={row.ship_mode}>
                  <td>{row.ship_mode}</td>
                  <td className="num-col">{formatInt(row.shipments)}</td>
                  <td className="num-col">{row.avg_lead.toFixed(2)}</td>
                  <td className="num-col">{row.median_lead.toFixed(0)}</td>
                  <td className="num-col">{formatCurrency(row.sales)}</td>
                  <td className={`num-col ${row.profit < 0 ? "profit-neg" : "profit-pos"}`}>
                    {formatCurrency(row.profit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card-head">
          <div>
            <h2 className="card-title">Sampel Pengiriman Terbaru</h2>
            <div className="card-sub">15 catatan terakhir sesuai cakupan filter</div>
          </div>
        </div>

        <div className="table-wrap" style={{ maxHeight: 230 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Moda</th>
                <th>State</th>
                <th>Kategori</th>
                <th className="num-col">Lead (Hr)</th>
                <th className="num-col">Sales</th>
                <th className="num-col">Profit</th>
              </tr>
            </thead>
            <tbody>
              {tables.recent_shipments.map((row, idx) => (
                <tr key={`${row.order_date}-${row.state}-${idx}`}>
                  <td>{row.order_date}</td>
                  <td>{row.ship_mode}</td>
                  <td>{row.state}</td>
                  <td>{row.category}</td>
                  <td className="num-col">{row.lead_time_days}</td>
                  <td className="num-col">{formatCurrency(row.sales)}</td>
                  <td className={`num-col ${row.profit < 0 ? "profit-neg" : "profit-pos"}`}>
                    {formatCurrency(row.profit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}