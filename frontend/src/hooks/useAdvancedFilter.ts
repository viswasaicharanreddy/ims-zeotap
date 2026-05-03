import { useState, useMemo } from 'react';

export interface FilterConfig {
  key: string;
  operator: 'eq' | 'contains' | 'gt' | 'lt' | 'gte' | 'lte' | 'in';
  value: any;
}

export interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

export function useAdvancedFilter<T extends Record<string, any>>(
  data: T[],
  initialFilters: FilterConfig[] = [],
  initialSort: SortConfig | null = null
) {
  const [filters, setFilters] = useState<FilterConfig[]>(initialFilters);
  const [sort, setSort] = useState<SortConfig | null>(initialSort);
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = useMemo(() => {
    let result = [...data];

    // Text search across all string fields
    if (searchTerm) {
      result = result.filter(item =>
        Object.values(item).some(val =>
          String(val).toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }

    // Apply filters
    result = result.filter(item => {
      return filters.every(filter => {
        const value = item[filter.key];

        switch (filter.operator) {
          case 'eq':
            return value === filter.value;
          case 'contains':
            return String(value).toLowerCase().includes(String(filter.value).toLowerCase());
          case 'gt':
            return value > filter.value;
          case 'lt':
            return value < filter.value;
          case 'gte':
            return value >= filter.value;
          case 'lte':
            return value <= filter.value;
          case 'in':
            return Array.isArray(filter.value) && filter.value.includes(value);
          default:
            return true;
        }
      });
    });

    // Apply sorting
    if (sort) {
      result.sort((a, b) => {
        const aVal = a[sort.key];
        const bVal = b[sort.key];

        if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [data, filters, sort, searchTerm]);

  return {
    filtered,
    filters,
    sort,
    searchTerm,
    setFilters,
    addFilter: (filter: FilterConfig) => setFilters(prev => [...prev, filter]),
    removeFilter: (index: number) => setFilters(prev => prev.filter((_, i) => i !== index)),
    updateFilter: (index: number, filter: FilterConfig) =>
      setFilters(prev => prev.map((f, i) => (i === index ? filter : f))),
    clearFilters: () => setFilters([]),
    setSort,
    setSearchTerm,
    reset: () => {
      setFilters([]);
      setSort(null);
      setSearchTerm('');
    },
  };
}

// Hook for multi-select with filtering
export function useMultiSelect<T extends { id: string }>(items: T[] = []) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  return {
    selected: Array.from(selected),
    isSelected: (id: string) => selected.has(id),
    toggle: (id: string) => {
      const newSet = new Set(selected);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      setSelected(newSet);
    },
    selectAll: () => setSelected(new Set(items.map(i => i.id))),
    deselectAll: () => setSelected(new Set()),
    getSelectedItems: () => items.filter(i => selected.has(i.id)),
  };
}
