export const THEME_PALETTE = {
  bgMain: "#111215",
  bgCard: "#1A1B1F",
  bgElevated: "#22242A",
  border: "#272930",
  borderStrong: "#343741",
  textPrimary: "#F3F4F6",
  textSecondary: "#B4B9C4",
  textMuted: "#7F8594",
  accentGold: "#D6A854",
  accentEmerald: "#4EA885",
  accentBlue: "#5E8FC4",
  accentCoral: "#C97067",
  discreteColors: ["#D6A854", "#4EA885", "#5E8FC4", "#C97067", "#9583C4"],
  sequentialScale: [
    [0.0, "#232834"],
    [0.25, "#2F5E62"],
    [0.5, "#4EA885"],
    [0.75, "#D6A854"],
    [1.0, "#C97067"],
  ],
};

export const PLOTLY_CONFIG = {
  responsive: true,
  displayModeBar: "hover",
  displaylogo: false,
  modeBarButtonsToRemove: [
    "lasso2d",
    "select2d",
    "autoScale2d",
    "zoomIn2d",
    "zoomOut2d",
  ],
};

export function basePlotlyLayout({
  xaxisTitle = "",
  yaxisTitle = "",
  height = 330,
  isGeo = false,
  showLegend = true,
  extra = {},
} = {}) {
  const layout = {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: {
      color: THEME_PALETTE.textSecondary,
      family: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
      size: 11.5,
    },
    showlegend: showLegend,
    legend: {
      orientation: "h",
      yanchor: "bottom",
      y: 1.02,
      xanchor: "left",
      x: 0,
      bgcolor: "rgba(0,0,0,0)",
      font: { size: 11, color: THEME_PALETTE.textSecondary },
    },
    hoverlabel: {
      bgcolor: "#18191E",
      bordercolor: "#343741",
      font: { color: "#F3F4F6", size: 12, family: "Inter, sans-serif" },
    },
    margin: { l: 46, r: 12, t: showLegend ? 36 : 14, b: 40 },
    height,
    autosize: true,
    ...extra,
  };

  if (isGeo) {
    layout.margin = { l: 0, r: 0, t: 4, b: 0 };
    layout.geo = {
      scope: "usa",
      bgcolor: "rgba(0,0,0,0)",
      landcolor: "#23252C",
      lakecolor: "#1A1B1F",
      subunitcolor: "#1A1B1F",
      countrycolor: "#343741",
      showlakes: true,
      showframe: false,
      projection: { type: "albers usa" },
    };
  } else {
    layout.xaxis = {
      title: { text: xaxisTitle, font: { size: 11, color: THEME_PALETTE.textMuted } },
      tickfont: { size: 11, color: THEME_PALETTE.textMuted },
      gridcolor: "rgba(255, 255, 255, 0.05)",
      showline: true,
      linecolor: "rgba(255, 255, 255, 0.08)",
      zeroline: false,
      ...(extra.xaxis || {}),
    };
    layout.yaxis = {
      title: { text: yaxisTitle, font: { size: 11, color: THEME_PALETTE.textMuted } },
      tickfont: { size: 11, color: THEME_PALETTE.textMuted },
      gridcolor: "rgba(255, 255, 255, 0.05)",
      showline: false,
      zerolinecolor: "#343741",
      ...(extra.yaxis || {}),
    };
  }

  return layout;
}

export const formatInt = (n) => new Intl.NumberFormat("en-US").format(Math.round(n || 0));
export const formatCurrency = (n) =>
  `$${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n || 0))}`;