import { useEffect, useState } from "react";
import Header from "./components/Header";
import FilterBar from "./components/FilterBar";
import KpiGrid from "./components/KpiGrid";
import AnalyticsTab from "./components/AnalyticsTab";
import DataTablesTab from "./components/DataTablesTab";

const EMPTY_FILTERS = {
  years: [],
  regions: [],
  states: [],
  cities: [],
  categories: [],
};

export default function App() {
  const [filterOptions, setFilterOptions] = useState({
    years: [],
    regions: [],
    categories: [],
    region_states: {},
    state_cities: {},
    year_min: null,
    year_max: null,
  });
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [dashboard, setDashboard] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 1. Muat daftar filter sekali di awal
  useEffect(() => {
    let cancelled = false;
    async function loadFilters() {
      try {
        const res = await fetch("/api/filters");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!cancelled) setFilterOptions(json);
      } catch (err) {
        if (!cancelled) setError(`Gagal memuat opsi filter: ${err.message}`);
      }
    }
    loadFilters();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Muat data dashboard setiap kali filter berubah
  useEffect(() => {
    const controller = new AbortController();
    async function loadDashboard() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (filters.years.length) params.set("years", filters.years.join(","));
        if (filters.regions.length) params.set("regions", filters.regions.join(","));
        if (filters.states.length) params.set("states", filters.states.join(","));
        if (filters.cities.length) params.set("cities", filters.cities.join(","));
        if (filters.categories.length) params.set("categories", filters.categories.join(","));

        const qs = params.toString();
        const res = await fetch(`/api/dashboard${qs ? `?${qs}` : ""}`, {
          signal: controller.signal,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || `HTTP ${res.status}`);
        setDashboard(json);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(`Gagal terhubung ke API Supabase: ${err.message}`);
        }
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
    return () => controller.abort();
  }, [filters]);

  return (
    <div className="dashboard-shell">
      <Header
        yearMin={dashboard?.meta?.year_min ?? filterOptions.year_min}
        yearMax={dashboard?.meta?.year_max ?? filterOptions.year_max}
      />

      <FilterBar
        options={filterOptions}
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(EMPTY_FILTERS)}
      />

      {loading && dashboard && (
        <div className="loading-strip">Memperbarui data sesuai filter...</div>
      )}

      {error ? (
        <div className="glass-card status-box error">{error}</div>
      ) : !dashboard ? (
        <div className="glass-card status-box">Memuat data pengiriman dari Supabase...</div>
      ) : dashboard.empty ? (
        <div className="glass-card status-box">
          Tidak ada data pengiriman yang cocok dengan kombinasi filter saat ini. Klik{" "}
          <strong>Reset</strong> untuk kembali.
        </div>
      ) : (
        <>
          <KpiGrid kpis={dashboard.kpis} />

          <nav className="tabs-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "overview"}
              className={`tab-btn ${activeTab === "overview" ? "active" : ""}`}
              onClick={() => setActiveTab("overview")}
            >
              Ringkasan Analitik
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "tables"}
              className={`tab-btn ${activeTab === "tables" ? "active" : ""}`}
              onClick={() => setActiveTab("tables")}
            >
              Peringkat Wilayah &amp; Data
            </button>
          </nav>

          {activeTab === "overview" ? (
            <AnalyticsTab
              charts={dashboard.charts}
              lossOrders={dashboard.kpis.loss_orders}
            />
          ) : (
            <DataTablesTab tables={dashboard.tables} />
          )}
        </>
      )}
    </div>
  );
}