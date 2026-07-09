import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FilterBarProps {
  plans: string[];
  contracts: string[];
  cities: string[];
  genders: string[];
  planFilter: string;
  setPlanFilter: (val: string) => void;
  contractFilter: string;
  setContractFilter: (val: string) => void;
  cityFilter: string;
  setCityFilter: (val: string) => void;
  genderFilter: string;
  setGenderFilter: (val: string) => void;
  riskFilter: string;
  setRiskFilter: (val: string) => void;
  onReset: () => void;
}

export function FilterBar({
  plans,
  contracts,
  cities,
  genders,
  planFilter,
  setPlanFilter,
  contractFilter,
  setContractFilter,
  cityFilter,
  setCityFilter,
  genderFilter,
  setGenderFilter,
  riskFilter,
  setRiskFilter,
  onReset,
}: FilterBarProps) {
  const hasActiveFilters = planFilter || contractFilter || cityFilter || genderFilter || riskFilter;

  return (
    <div className="glass-card rounded-xl p-4 flex flex-wrap gap-4 items-center justify-between no-print">
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground mr-2 font-semibold">
          <Filter className="h-3.5 w-3.5 text-primary" /> Filter Workspace
        </div>

        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-3 py-1 text-xs outline-none min-w-[120px]"
        >
          <option value="">All Plans</option>
          {plans.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={contractFilter}
          onChange={(e) => setContractFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-3 py-1 text-xs outline-none min-w-[120px]"
        >
          <option value="">All Contracts</option>
          {contracts.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-3 py-1 text-xs outline-none min-w-[120px]"
        >
          <option value="">All Cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-3 py-1 text-xs outline-none min-w-[100px]"
        >
          <option value="">All Genders</option>
          {genders.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-3 py-1 text-xs outline-none min-w-[120px]"
        >
          <option value="">All Risks</option>
          <option value="high">High Risk</option>
          <option value="medium">Medium Risk</option>
          <option value="low">Low Risk</option>
        </select>
      </div>

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="text-xs hover:bg-muted font-normal text-muted-foreground"
        >
          Reset Filters
        </Button>
      )}
    </div>
  );
}
