import { useI18n } from "../i18n/index.tsx";

interface Props<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (value: T) => void;
}

export function Choice<T extends string | number>({ label, value, options, onChange }: Props<T>) {
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div className="options">
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={label}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      <p className="hint">{options.find((option) => option.value === value)?.hint}</p>
    </fieldset>
  );
}

interface MultiProps<T extends string | number> {
  label: string;
  values: T[];
  options: { value: T; label: string; hint?: string }[];
  onChange: (values: T[]) => void;
}

/** Buttons that each turn an option on or off. The last one left on can't be turned off. */
export function MultiChoice<T extends string | number>({ label, values, options, onChange }: MultiProps<T>) {
  const { t, list } = useI18n();
  const toggle = (value: T) => {
    if (!values.includes(value)) {
      onChange(options.map((o) => o.value).filter((v) => v === value || values.includes(v)));
    } else if (values.length > 1) {
      onChange(values.filter((v) => v !== value));
    }
  };
  const chosen = options.filter((option) => values.includes(option.value));
  const hint = chosen.length === 1 ? chosen[0].hint : t("choice.mixes", { list: list(chosen.map((o) => o.label)) });
  return (
    <fieldset className="choice">
      <legend>{label} <span className="hint">{t("choice.many")}</span></legend>
      <div className="options">
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="checkbox"
              checked={values.includes(option.value)}
              onChange={() => toggle(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      <p className="hint">{hint}</p>
    </fieldset>
  );
}
