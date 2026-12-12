import { useEffect, useMemo, useRef, useState } from "react";

export default function MultiSelect({
  label,
  options,
  selected,
  onChange,
  placeholder,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => String(opt).toLowerCase().includes(q));
  }, [options, query]);

  const toggleOption = (opt) => {
    const exists = selected.includes(opt);
    if (exists) {
      onChange(selected.filter((item) => item !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  return (
    <div className="filter-field" ref={ref}>
      <label className="filter-label">{label}</label>
      <div
        className={`ms-control ${open ? "open" : ""}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <div className="ms-tags">
          {selected.length === 0 ? (
            <span className="ms-placeholder">{placeholder}</span>
          ) : (
            selected.map((val) => (
              <span className="ms-tag" key={val}>
                {val}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleOption(val);
                  }}
                  aria-label={`Hapus ${val}`}
                >
                  ×
                </button>
              </span>
            ))
          )}
        </div>
        <svg className="ms-caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>

      {open && (
        <div className="ms-popover">
          {options.length > 6 && (
            <input
              type="text"
              className="ms-search"
              placeholder={`Cari ${label.toLowerCase()}...`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
          )}
          <ul className="ms-list">
            {filteredOptions.length === 0 ? (
              <li className="ms-empty">Tidak ditemukan</li>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = selected.includes(opt);
                return (
                  <li
                    key={opt}
                    className={`ms-option ${isSelected ? "selected" : ""}`}
                    onClick={() => toggleOption(opt)}
                  >
                    <span>{opt}</span>
                    {isSelected && <span className="ms-check">✓</span>}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}