"use client";

import type { ReactNode } from "react";

/** 토스 미니앱 스타일 세그먼트 탭 */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  variant = "grey",
}: {
  value: T;
  options: { id: T; label: string; sub?: string }[];
  onChange: (next: T) => void;
  ariaLabel: string;
  variant?: "grey" | "solid";
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`grid gap-1 rounded-2xl p-1 ${
        variant === "solid" ? "bg-white shadow-card" : "bg-grey-200/70"
      }`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const active = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.id)}
            className={`rounded-xl px-2 py-2.5 text-center transition active:scale-[0.99] ${
              active
                ? variant === "solid"
                  ? "bg-brand text-white shadow-sm"
                  : "bg-white text-ink shadow-sm"
                : variant === "solid"
                  ? "text-ink-muted"
                  : "text-ink-muted"
            }`}
          >
            <span className="block text-[13px] font-bold leading-tight">{option.label}</span>
            {option.sub ? (
              <span
                className={`mt-0.5 block text-[10px] font-medium leading-tight ${
                  active && variant === "solid" ? "text-white/80" : "text-ink-faint"
                }`}
              >
                {option.sub}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function Stepper({
  label,
  hint,
  valueLabel,
  onDecrease,
  onIncrease,
  disableDecrease,
  disableIncrease,
  ariaLabel,
}: {
  label: string;
  hint?: string;
  valueLabel: string;
  onDecrease: () => void;
  onIncrease: () => void;
  disableDecrease?: boolean;
  disableIncrease?: boolean;
  ariaLabel: string;
}) {
  return (
    <div className="rounded-xl bg-grey-100 px-3 py-2.5">
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[12px] font-semibold text-ink-muted">{label}</span>
        {hint ? <span className="text-[10px] text-ink-faint">{hint}</span> : null}
      </div>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onDecrease}
          disabled={disableDecrease}
          aria-label={`${ariaLabel} 줄이기`}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-lg font-bold leading-none text-ink-2 shadow-sm transition active:scale-95 disabled:opacity-35"
        >
          −
        </button>
        <span className="tnum text-base font-bold text-ink">{valueLabel}</span>
        <button
          type="button"
          onClick={onIncrease}
          disabled={disableIncrease}
          aria-label={`${ariaLabel} 늘리기`}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-lg font-bold leading-none text-ink-2 shadow-sm transition active:scale-95 disabled:opacity-35"
        >
          +
        </button>
      </div>
    </div>
  );
}

export function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: ReactNode;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-ink">{label}</p>
        {description ? (
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">{description}</p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? "bg-brand" : "bg-grey-300"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200 ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export function WonInput({
  value,
  onChange,
  ariaLabel,
  placeholder,
}: {
  value: number;
  onChange: (next: number) => void;
  ariaLabel: string;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value > 0 ? value.toLocaleString("ko-KR") : ""}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(event) => {
          const digits = event.target.value.replace(/[^0-9]/g, "").slice(0, 9);
          onChange(digits ? Number(digits) : 0);
        }}
        className="tnum w-full rounded-xl border border-transparent bg-grey-100 py-3 pl-4 pr-10 text-right text-[19px] font-bold text-ink placeholder:text-base placeholder:font-normal placeholder:text-ink-faint focus:border-brand focus:bg-white focus:outline-none"
      />
      <span className="pointer-events-none absolute right-3.5 top-3.5 text-sm font-medium text-ink-muted">
        원
      </span>
    </div>
  );
}

export function NumericInput({
  value,
  onChange,
  placeholder,
  suffix,
  ariaLabel,
  max,
  step = 1,
}: {
  value: number;
  onChange: (next: number) => void;
  placeholder?: string;
  suffix?: string;
  ariaLabel: string;
  max?: number;
  step?: number;
}) {
  return (
    <div className="relative">
      <input
        type="number"
        inputMode="decimal"
        min={0}
        max={max}
        step={step}
        value={value === 0 ? "" : String(value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(event) => {
          const raw = event.target.value;
          if (raw === "") {
            onChange(0);
            return;
          }
          const parsed = Number(raw);
          if (Number.isNaN(parsed)) return;
          onChange(Math.max(0, max ? Math.min(parsed, max) : parsed));
        }}
        className="tnum w-full rounded-xl border border-transparent bg-grey-100 py-2.5 pl-4 pr-9 text-right text-sm font-bold text-ink placeholder:font-normal placeholder:text-ink-faint focus:border-brand focus:bg-white focus:outline-none"
      />
      {suffix ? (
        <span className="pointer-events-none absolute right-3.5 top-2.5 text-[11px] text-ink-muted">
          {suffix}
        </span>
      ) : null}
    </div>
  );
}

/** 카드 안의 얇은 구분선 */
export function Divider() {
  return <div className="h-px w-full bg-grey-100" />;
}

/** 금액 한 줄 (라벨 + 값) */
export function AmountRow({
  label,
  sub,
  value,
  emphasis,
  tone = "default",
}: {
  label: string;
  sub?: string;
  value: string;
  emphasis?: boolean;
  tone?: "default" | "muted" | "negative" | "positive";
}) {
  const toneClass =
    tone === "negative"
      ? "text-negative"
      : tone === "positive"
        ? "text-positive"
        : tone === "muted"
          ? "text-ink-muted"
          : "text-ink";
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <span className="min-w-0 text-[13px] text-ink-2">
        {label}
        {sub ? <span className="ml-1 text-[10px] text-ink-faint">{sub}</span> : null}
      </span>
      <span
        className={`tnum shrink-0 ${emphasis ? "text-[15px] font-bold" : "text-[13px] font-semibold"} ${toneClass}`}
      >
        {value}
      </span>
    </div>
  );
}

/** 작은 회색 보조 문구 박스 */
export function Note({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl bg-grey-100 px-3 py-2.5 text-[11px] leading-relaxed text-ink-muted">
      {children}
    </p>
  );
}
