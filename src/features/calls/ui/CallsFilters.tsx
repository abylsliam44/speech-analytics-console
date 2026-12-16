import { Button, Input, Select } from '@/shared/ui';
import { TOPIC_LABELS } from '@/shared/lib/format';
import type { CallFilters } from '../hooks/useCallFilters';
import styles from './calls.module.css';

const RISK_OPTIONS = [
  { value: 'all', label: 'Any risk' },
  { value: 'high', label: 'High risk' },
  { value: 'medium', label: 'Medium risk' },
  { value: 'low', label: 'Low risk' },
];
const STATUS_OPTIONS = [
  { value: 'all', label: 'All calls' },
  { value: 'needs_review', label: 'Needs review' },
  { value: 'reviewed', label: 'Reviewed' },
];
const TOPIC_OPTIONS = [{ value: 'all', label: 'All topics' }, ...Object.entries(TOPIC_LABELS).map(([value, label]) => ({ value, label }))];

export interface CallsFiltersProps {
  filters: CallFilters;
  searchInput: string;
  onSearchInput: (v: string) => void;
  onChange: (patch: Partial<CallFilters>) => void;
  onReset: () => void;
  isFiltered: boolean;
}

/** Presenter: filter bar for the calls list. */
export function CallsFilters({ filters, searchInput, onSearchInput, onChange, onReset, isFiltered }: CallsFiltersProps) {
  return (
    <div className={styles.filters}>
      <Input
        label="Search"
        placeholder="Call ID, operator or word in transcript (e.g. кредит)"
        value={searchInput}
        onChange={(e) => onSearchInput(e.target.value)}
        className={styles.search}
      />
      <Select label="Status" value={filters.status} options={STATUS_OPTIONS} onChange={(e) => onChange({ status: e.target.value })} />
      <Select label="Risk" value={filters.risk} options={RISK_OPTIONS} onChange={(e) => onChange({ risk: e.target.value })} />
      <Select label="Topic" value={filters.topic} options={TOPIC_OPTIONS} onChange={(e) => onChange({ topic: e.target.value })} />
      <Button variant="ghost" onClick={onReset} disabled={!isFiltered} className={styles.resetBtn}>
        Reset
      </Button>
    </div>
  );
}
