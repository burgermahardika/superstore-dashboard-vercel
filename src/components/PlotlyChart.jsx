import { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";
import { PLOTLY_CONFIG } from "../utils/theme";

export default function PlotlyChart({ data, layout, config = PLOTLY_CONFIG }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    Plotly.react(el, data, layout, config);

    const observer = new ResizeObserver(() => {
      if (el) Plotly.Plots.resize(el);
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [data, layout, config]);

  useEffect(() => {
    const el = containerRef.current;
    return () => {
      if (el) Plotly.purge(el);
    };
  }, []);

  return <div ref={containerRef} style={{ width: "100%" }} />;
}