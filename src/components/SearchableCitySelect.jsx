import { useEffect, useRef, useState } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';

export default function SearchableCitySelect({
  cities = [],
  value = 'All',
  onChange,
  placeholder = 'Search city...',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value === 'All' ? '' : value);
  const wrapRef = useRef(null);

  useEffect(() => {
    setQuery(value === 'All' ? '' : value);
  }, [value]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = ['All', ...cities].filter((ct) =>
    ct.toLowerCase().includes(q)
  );

  function selectCity(ct) {
    onChange(ct);
    setQuery(ct === 'All' ? '' : ct);
    setOpen(false);
  }

  return (
    <div className="cs-wrap" ref={wrapRef}>
      <div className={`cs-input-box ${open ? 'is-open' : ''}`}>
        <MapPin size={15} strokeWidth={1.6} className="cs-icon" />
        <input
          type="text"
          value={query}
          placeholder={value === 'All' ? 'All cities' : placeholder}
          aria-label="Search or choose a city"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            setOpen(true);
            if (!val.trim()) onChange('All');
          }}
        />
        <ChevronDown
          size={15}
          strokeWidth={1.6}
          className={`cs-chev ${open ? 'is-open' : ''}`}
          onClick={() => setOpen((p) => !p)}
        />
      </div>

      {open && (
        <ul className="cs-menu" role="listbox">
          {filtered.length === 0 ? (
            <li className="cs-empty">No matching city</li>
          ) : (
            filtered.map((ct) => {
              const isSelected = value === ct;
              return (
                <li
                  key={ct}
                  role="option"
                  aria-selected={isSelected}
                  className={`cs-option ${isSelected ? 'is-selected' : ''}`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectCity(ct);
                  }}
                >
                  {ct === 'All' ? 'All cities' : ct}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
