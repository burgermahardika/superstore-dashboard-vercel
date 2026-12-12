import PlotlyChart from "./PlotlyChart";
import { THEME_PALETTE, basePlotlyLayout, formatInt } from "../utils/theme";

function Card({ title, subtitle, pill, note, children }) {
  return (
    <div className="glass-card">
      <div className="card-head">
        <div>
          <h2 className="card-title">{title}</h2>
          <div className="card-sub">{subtitle}</div>
        </div>
        {pill && <div className="card-pill">{pill}</div>}
      </div>
      {children}
      {note && (
        <div className="card-note">
          <strong>Catatan:</strong> {note}
        </div>
      )}
    </div>
  );
}

export default function AnalyticsTab({ charts, lossOrders }) {
  const colors = THEME_PALETTE.discreteColors;

  // 1. Choropleth Map USA
  const mapTraces = [
    {
      type: "choropleth",
      locationmode: "USA-states",
      locations: charts.map_data.map((d) => d.state_code),
      z: charts.map_data.map((d) => d.avg_lead_time),
      text: charts.map_data.map((d) => d.state),
      customdata: charts.map_data.map((d) => [d.shipments, d.sales]),
      colorscale: THEME_PALETTE.sequentialScale,
      marker: { line: { color: "#1A1B1F", width: 0.9 } },
      hovertemplate:
        "<b>%{text}</b><br>Avg Lead Time: %{z:.2f} hr<br>Kiriman: %{customdata[0]:,}<br>Sales: $%{customdata[1]:,.0f}<extra></extra>",
      colorbar: {
        thickness: 9,
        len: 0.72,
        title: { text: "Hari", font: { size: 10.5, color: "#B4B9C4" } },
        tickfont: { size: 10, color: "#7F8594" },
      },
    },
  ];
  const mapPill = charts.slowest_state
    ? `Terlama: ${charts.slowest_state.state} (${charts.slowest_state.avg_lead_time.toFixed(1)} hr)`
    : "";

  // 2. Time Series Line Chart
  const tsModes = Object.keys(charts.ts_by_mode).sort();
  const tsTraces = tsModes.map((mode, idx) => {
    const pts = charts.ts_by_mode[mode];
    return {
      type: "scatter",
      mode: "lines+markers",
      name: mode,
      x: pts.map((p) => p.order_year),
      y: pts.map((p) => p.avg_lead_time),
      customdata: pts.map((p) => p.shipments),
      line: {
        width: 2.6,
        shape: "spline",
        smoothing: 0.8,
        color: colors[idx % colors.length],
      },
      marker: {
        size: 7.5,
        color: colors[idx % colors.length],
        line: { width: 1.8, color: "#1A1B1F" },
      },
      hovertemplate: `<b>${mode}</b><br>Tahun: %{x}<br>Avg Lead Time: %{y:.2f} hr<br>Kiriman: %{customdata:,}<extra></extra>`,
    };
  });

  // 3. Grouped Bar Chart
  const barTraces = charts.ship_modes.map((mode, idx) => {
    const items = charts.bar_by_mode[mode] || [];
    return {
      type: "bar",
      name: mode,
      x: items.map((i) => i.category),
      y: items.map((i) => i.avg_lead_time),
      customdata: items.map((i) => i.shipments),
      marker: {
        color: colors[idx % colors.length],
        cornerradius: 6,
      },
      hovertemplate: `<b>${mode}</b><br>Kategori: %{x}<br>Avg Lead Time: %{y:.2f} hr<br>Kiriman: %{customdata:,}<extra></extra>`,
    };
  });

  // 4. Treemap
  const treeTraces = [
    {
      type: "treemap",
      ids: charts.tree_data.ids,
      labels: charts.tree_data.labels,
      parents: charts.tree_data.parents,
      values: charts.tree_data.values,
      branchvalues: "total",
      root: { color: "rgba(0,0,0,0)" },
      tiling: { pad: 2 },
      textfont: { color: "#F3F4F6" },
      marker: {
        colors: charts.tree_data.colors,
        colorscale: THEME_PALETTE.sequentialScale,
        cornerradius: 3,
        line: { width: 1.3, color: "#1A1B1F" },
        showscale: true,
        colorbar: {
          thickness: 9,
          len: 0.75,
          title: { text: "Hari", font: { size: 10.5, color: "#B4B9C4" } },
          tickfont: { size: 10, color: "#7F8594" },
        },
      },
      hovertemplate:
        "<b>%{label}</b><br>Sales: $%{value:,.0f}<br>Avg Lead Time: %{color:.2f} hr<extra></extra>",
    },
  ];

  // 5. Box Plot
  const boxModes = Object.keys(charts.box_by_mode).sort();
  const boxTraces = boxModes.map((mode, idx) => ({
    type: "box",
    name: mode,
    y: charts.box_by_mode[mode],
    boxpoints: "outliers",
    marker: { size: 5, opacity: 0.65, color: colors[idx % colors.length] },
    line: { width: 1.7, color: colors[idx % colors.length] },
  }));

  // 6. Scatter Plot (Sales vs Profit)
  const scatterCats = Object.keys(charts.scatter_by_category).sort();
  const sizeref = (2.0 * Math.max(charts.max_quantity || 1, 1)) / (20 ** 2);
  const scatterTraces = scatterCats.map((cat, idx) => {
    const b = charts.scatter_by_category[cat];
    return {
      type: "scatter",
      mode: "markers",
      name: cat,
      x: b.x,
      y: b.y,
      customdata: b.customdata,
      marker: {
        color: colors[idx % colors.length],
        opacity: 0.72,
        size: b.quantity,
        sizemode: "area",
        sizeref,
        sizemin: 4,
        line: { width: 0.6, color: "#1A1B1F" },
      },
      hovertemplate:
        `<b>${cat}</b><br>Sales: $%{x:,.2f}<br>Profit: $%{y:,.2f}<br>Kota: %{customdata[0]}, %{customdata[1]}<br>Moda: %{customdata[2]} (%{customdata[3]} hr) · Qty: %{customdata[4]}<extra></extra>`,
    };
  });

  return (
    <div className="charts-stack">
      {/* Row 1 */}
      <div className="row-r1">
        <Card
          title="Sebaran Rata-rata Lead Time Antar Negara Bagian"
          subtitle="Pemetaan durasi kirim per wilayah untuk prioritas evaluasi rute"
          pill={mapPill}
          note="Gradasi dari hijau-teal ke emas dan terakota menyoroti negara bagian dengan rata-rata waktu tunggu paling tinggi."
        >
          <PlotlyChart
            data={mapTraces}
            layout={basePlotlyLayout({ height: 340, isGeo: true, showLegend: false })}
          />
        </Card>

        <Card
          title="Tren Lead Time per Moda Lintas Tahun"
          subtitle="Konsistensi SLA tiap tingkat layanan pengiriman"
          note="Standard Class bertahan di ~5 hari dan Same Day mendekati 0 hari secara konsisten di seluruh tahun."
        >
          <PlotlyChart
            data={tsTraces}
            layout={basePlotlyLayout({
              xaxisTitle: "Tahun",
              yaxisTitle: "Rata-rata Lead Time (Hari)",
              height: 340,
              extra: { xaxis: { dtick: 1, tickformat: "d" } },
            })}
          />
        </Card>
      </div>

      {/* Row 2 */}
      <div className="row-r2">
        <Card
          title="Lead Time per Kategori & Moda"
          subtitle="Perbandingan durasi kirim antar lini produk"
          note="Selisih waktu tunggu jauh lebih dipengaruhi moda layanan ketimbang jenis barang yang dikirim."
        >
          <PlotlyChart
            data={barTraces}
            layout={basePlotlyLayout({
              xaxisTitle: "Kategori Produk",
              yaxisTitle: "Rata-rata Lead Time (Hari)",
              height: 325,
              extra: { barmode: "group", bargap: 0.24, bargroupgap: 0.1 },
            })}
          />
        </Card>

        <Card
          title="Hierarki Nilai Kiriman (Sales) & Lead Time"
          subtitle="Proporsi kontribusi sales per Region, State, dan Kategori"
          note="Luas blok mencerminkan porsi nilai pengiriman (Sales), sementara warna hangat menandai wilayah dengan lead time lebih panjang."
        >
          <PlotlyChart
            data={treeTraces}
            layout={basePlotlyLayout({
              height: 325,
              showLegend: false,
              extra: { margin: { l: 2, r: 2, t: 6, b: 2 } },
            })}
          />
        </Card>
      </div>

      {/* Row 3 */}
      <div className="row-r3">
        <Card
          title="Sebaran & Outlier Lead Time per Moda"
          subtitle="Median, rentang interkuartil (IQR), dan titik ekstrem"
          note="Sebaran durasi terpisah tegas antar moda layanan dengan pola outlier yang terkendali."
        >
          <PlotlyChart
            data={boxTraces}
            layout={basePlotlyLayout({
              xaxisTitle: "Moda Pengiriman",
              yaxisTitle: "Lead Time (Hari)",
              height: 315,
              showLegend: false,
            })}
          />
        </Card>

        <Card
          title="Hubungan Nilai Kiriman (Sales) & Profitabilitas"
          subtitle="Deteksi transaksi bernilai tinggi dengan profit negatif"
          pill={`${formatInt(lossOrders)} transaksi rugi`}
          note="Sejumlah kiriman bernilai besar berada di bawah garis profit nol—indikasi perlunya evaluasi struktur diskon dan biaya distribusi."
        >
          <PlotlyChart
            data={scatterTraces}
            layout={basePlotlyLayout({
              xaxisTitle: "Nilai Kiriman / Sales ($)",
              yaxisTitle: "Profit ($)",
              height: 315,
              extra: {
                shapes: [
                  {
                    type: "line",
                    xref: "paper",
                    x0: 0,
                    x1: 1,
                    y0: 0,
                    y1: 0,
                    line: { color: "#7F8594", width: 1.2, dash: "dot" },
                  },
                ],
                annotations: [
                  {
                    xref: "paper",
                    x: 0.99,
                    y: 0,
                    text: "Batas Profit 0",
                    showarrow: false,
                    yanchor: "top",
                    xanchor: "right",
                    font: { size: 10, color: "#7F8594" },
                  },
                ],
              },
            })}
          />
        </Card>
      </div>
    </div>
  );
}