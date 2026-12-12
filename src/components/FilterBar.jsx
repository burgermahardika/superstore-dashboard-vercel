import { useMemo } from "react";
import MultiSelect from "./MultiSelect";

export default function FilterBar({ options, filters, onChange, onReset }) {
  const availableStates = useMemo(() => {
    const map = options.region_states || {};
    const targetRegions = filters.regions.length > 0 ? filters.regions : options.regions;
    const set = new Set();
    targetRegions.forEach((r) => (map[r] || []).forEach((s) => set.add(s)));
    return Array.from(set).sort();
  }, [options, filters.regions]);

  const availableCities = useMemo(() => {
    const map = options.state_cities || {};
    const targetStates = filters.states.length > 0 ? filters.states : availableStates;
    const set = new Set();
    targetStates.forEach((s) => (map[s] || []).forEach((c) => set.add(c)));
    return Array.from(set).sort();
  }, [options, filters.states, availableStates]);

  const handleRegionsChange = (nextRegions) => {
    const map = options.region_states || {};
    const validStates = new Set();
    (nextRegions.length ? nextRegions : options.regions).forEach((r) =>
      (map[r] || []).forEach((s) => validStates.add(s))
    );
    const prunedStates = filters.states.filter((s) => validStates.has(s));

    const cityMap = options.state_cities || {};
    const validCities = new Set();
    (prunedStates.length ? prunedStates : Array.from(validStates)).forEach((s) =>
      (cityMap[s] || []).forEach((c) => validCities.add(c))
    );
    const prunedCities = filters.cities.filter((c) => validCities.has(c));

    onChange({
      ...filters,
      regions: nextRegions,
      states: prunedStates,
      cities: prunedCities,
    });
  };

  const handleStatesChange = (nextStates) => {
    const cityMap = options.state_cities || {};
    const validCities = new Set();
    (nextStates.length ? nextStates : availableStates).forEach((s) =>
      (cityMap[s] || []).forEach((c) => validCities.add(c))
    );
    const prunedCities = filters.cities.filter((c) => validCities.has(c));

    onChange({
      ...filters,
      states: nextStates,
      cities: prunedCities,
    });
  };

  return (
    <section className="glass-card filter-card">
      <div className="filter-grid">
        <MultiSelect
          label="Tahun"
          options={options.years}
          selected={filters.years}
          onChange={(years) => onChange({ ...filters, years })}
          placeholder="Semua Tahun"
        />
        <MultiSelect
          label="Region"
          options={options.regions}
          selected={filters.regions}
          onChange={handleRegionsChange}
          placeholder="Semua Region"
        />
        <MultiSelect
          label="State"
          options={availableStates}
          selected={filters.states}
          onChange={handleStatesChange}
          placeholder="Semua State"
        />
        <MultiSelect
          label="City"
          options={availableCities}
          selected={filters.cities}
          onChange={(cities) => onChange({ ...filters, cities })}
          placeholder="Semua City"
        />
        <MultiSelect
          label="Kategori"
          options={options.categories}
          selected={filters.categories}
          onChange={(categories) => onChange({ ...filters, categories })}
          placeholder="Semua Kategori"
        />
        <button type="button" className="reset-btn" onClick={onReset}>
          Reset
        </button>
      </div>
    </section>
  );
}