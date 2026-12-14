"use client";

import { InputHTMLAttributes, forwardRef, useId } from "react";
import { cn } from "@/lib/utils/cn";

const labelStyles = "mb-1.5 block text-[12.5px] font-medium text-mr-text";
const hintStyles = "mt-1.5 text-[12.5px] leading-relaxed text-mr-text-muted";
const errorStyles = "mt-1.5 text-[12.5px] leading-relaxed text-mr-danger";

const controlStyles =
  "w-full rounded-lg border border-mr-border bg-mr-surface text-mr-text placeholder:text-mr-text-subtle " +
  "transition-[border-color,box-shadow] duration-[var(--mr-dur-micro)] " +
  "focus:border-mr-focus focus:outline-none focus:ring-2 focus:ring-mr-focus/25 " +
  "disabled:bg-mr-surface-subtle disabled:text-mr-text-muted disabled:cursor-not-allowed " +
  "aria-invalid:border-mr-danger aria-invalid:focus:ring-mr-danger/25";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, id, ...props }, ref) => {
    const inputId = id || props.name;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className={labelStyles}>
            {label}
            {props.required && <span className="ml-1 text-mr-danger" aria-hidden="true">*</span>}
          </label>
        )}
        <input
          id={inputId}
          className={cn(controlStyles, "h-10 px-3 text-[13.5px]", error && "border-mr-danger", className)}
          ref={ref}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          {...props}
        />
        {error && (
          <p id={`${inputId}-error`} className={errorStyles} role="alert">
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={`${inputId}-hint`} className={hintStyles}>
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  characterLimit?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, hint, error, characterLimit, id, ...props }, ref) => {
    const textareaId = id || props.name;
    const count = typeof props.value === "string" ? props.value.length : 0;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={textareaId} className={labelStyles}>
            {label}
            {props.required && <span className="ml-1 text-mr-danger" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative">
          <textarea
            ref={ref}
            id={textareaId}
            className={cn(
              controlStyles,
              "min-h-[104px] resize-y px-3 py-2.5 text-[13.5px] leading-relaxed",
              characterLimit && "pb-7",
              error && "border-mr-danger",
              className
            )}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={error ? `${textareaId}-error` : hint ? `${textareaId}-hint` : characterLimit ? `${textareaId}-count` : undefined}
            {...props}
          />
          {characterLimit && (
            <div className="pointer-events-none absolute bottom-1.5 right-2.5 text-[11px] tabular-nums text-mr-text-subtle">
              {count} / {characterLimit}
            </div>
          )}
        </div>
        {error && (
          <p id={`${textareaId}-error`} className={errorStyles} role="alert">
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={`${textareaId}-hint`} className={hintStyles}>
            {hint}
          </p>
        )}
        {characterLimit && !error && !hint && (
          <p id={`${textareaId}-count`} className={hintStyles}>
            {count} / {characterLimit} characters
          </p>
        )}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, hint, error, options, placeholder, id, ...props }, ref) => {
    const selectId = id || props.name;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={selectId} className={labelStyles}>
            {label}
            {props.required && <span className="ml-1 text-mr-danger" aria-hidden="true">*</span>}
          </label>
        )}
        <select
          id={selectId}
          className={cn(
            controlStyles,
            "h-10 appearance-none bg-[length:18px_18px] bg-[right_10px_center] bg-no-repeat px-3 pr-10 text-[13.5px]",
            "bg-[url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e\")]",
            error && "border-mr-danger",
            className
          )}
          ref={ref}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && (
          <p id={`${selectId}-error`} className={errorStyles} role="alert">
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={`${selectId}-hint`} className={hintStyles}>
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = "Select";

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, hint, id, ...props }, ref) => {
    const checkboxId = id || props.name;

    return (
      <div className="flex items-start gap-2.5">
        <input
          type="checkbox"
          id={checkboxId}
          className={cn(
            "mt-0.5 h-4 w-4 rounded border-mr-border-strong",
            "text-mr-brand-text focus:ring-2 focus:ring-mr-focus/30 focus:ring-offset-0",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            "checked:border-mr-brand-strong checked:bg-mr-brand-strong",
            className
          )}
          ref={ref}
          {...props}
        />
        <label htmlFor={checkboxId} className="cursor-pointer text-[13px] leading-relaxed text-mr-text">
          {label}
          {hint && <span className="ml-1 text-mr-text-muted">{hint}</span>}
        </label>
      </div>
    );
  }
);

Checkbox.displayName = "Checkbox";

export interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}

export function Field({ label, hint, error, required, children }: FieldProps) {
  const generatedId = useId();
  const id = `field-${generatedId}`;

  return (
    <div className="w-full">
      <label htmlFor={id} className={labelStyles}>
        {label}
        {required && <span className="ml-1 text-mr-danger" aria-hidden="true">*</span>}
      </label>
      <div id={id}>{children}</div>
      {error && <p className={errorStyles} role="alert">{error}</p>}
      {hint && !error && <p className={hintStyles}>{hint}</p>}
    </div>
  );
}
