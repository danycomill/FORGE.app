import { SegmentedControl } from './segmented-control';

const OPTIONS = [
  { value: '3', label: '3 días' },
  { value: '4', label: '4 días' },
  { value: '5', label: '5 días' },
  { value: '6', label: '6 días' },
] as const;

type Goal = (typeof OPTIONS)[number]['value'];

type GoalPickerProps = {
  /** De 3 a 6 días por semana (docs/05-reglas.md §1). */
  value: number;
  onChange: (days: number) => void;
};

/** Selector de la meta semanal, para el onboarding y Ajustes. */
export function GoalPicker({ value, onChange }: GoalPickerProps) {
  return (
    <SegmentedControl
      options={OPTIONS}
      value={String(value) as Goal}
      onChange={(goal) => onChange(Number(goal))}
    />
  );
}
