"use client";

import { InputHTMLAttributes, forwardRef, useId } from "react";
import { cn } from "@/lib/utils/cn";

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
          <label htmlFor={inputId} className="block text-caption text-mr-text-muted mb-1.5">
            {label}
            {props.required && <span className="text-mr-danger ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <input
          id={inputId}
          className={cn(
            "w-full h-9 rounded-md border bg-mr-surface text-mr-text placeholder:text-mr-text-subtle",
            "transition-colors duration-150",
            "focus:outline-none focus:ring-2 focus:ring-mr-focus focus:border-mr-focus",
            "disabled:bg-mr-surface-subtle disabled:text-mr-text-muted disabled:cursor-not-allowed",
            "aria-invalid:focus:ring-mr-danger aria-invalid:border-mr-danger",
            error && "border-mr-danger focus:ring-mr-danger",
            className
          )}
          ref={ref}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          {...props}
        />
        {error && (
          <p id={`${inputId}-error`} className="mt-1.5 text-sm text-mr-danger" role="alert">
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={`${inputId}-hint`} className="mt-1.5 text-sm text-mr-text-muted">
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

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={textareaId} className="block text-caption text-mr-text-muted mb-1.5">
            {label}
            {props.required && <span className="text-mr-danger ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative">
          <textarea
            ref={ref}
            id={textareaId}
            className={cn(
              "w-full rounded-md border bg-mr-surface text-mr-text placeholder:text-mr-text-subtle resize-y",
              "px-3 py-2.5 text-sm transition-colors duration-150",
              "focus:outline-none focus:ring-2 focus:ring-mr-focus focus:border-mr-focus",
              "disabled:bg-mr-surface-subtle disabled:text-mr-text-muted disabled:cursor-not-allowed",
              "aria-invalid:focus:ring-mr-danger aria-invalid:border-mr-danger",
              error && "border-mr-danger focus:ring-mr-danger",
              className
            )}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={error ? `${textareaId}-error` : hint ? `${textareaId}-hint` : characterLimit ? `${textareaId}-count` : undefined}
            {...props}
          />
          {characterLimit && (
            <div className="absolute bottom-1.5 right-2 text-caption text-mr-text-subtle">
              {(typeof props.value === "string" ? props.value.length : 0) || 0} / {characterLimit}
            </div>
          )}
        </div>
        {error && (
          <p id={`${textareaId}-error`} className="mt-1.5 text-sm text-mr-danger" role="alert">
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={`${textareaId}-hint`} className="mt-1.5 text-sm text-mr-text-muted">
            {hint}
          </p>
        )}
        {characterLimit && !error && !hint && (
          <p id={`${textareaId}-count`} className="mt-1.5 text-sm text-mr-text-muted">
            {(typeof props.value === "string" ? props.value.length : 0) || 0} / {characterLimit} characters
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
          <label htmlFor={selectId} className="block text-caption text-mr-text-muted mb-1.5">
            {label}
            {props.required && <span className="text-mr-danger ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <select
          id={selectId}
          className={cn(
            "w-full h-9 rounded-md border bg-mr-surface text-mr-text",
            "px-3 py-2 text-sm transition-colors duration-150 appearance-none",
            "focus:outline-none focus:ring-2 focus:ring-mr-focus focus:border-mr-focus",
            "disabled:bg-mr-surface-subtle disabled:text-mr-text-muted disabled:cursor-not-allowed",
            "aria-invalid:focus:ring-mr-danger aria-invalid:border-mr-danger",
            "bg-[url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e\")] bg-right-2 bg-center bg-no-repeat pr-10",
            error && "border-mr-danger focus:ring-mr-danger",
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
          <p id={`${selectId}-error`} className="mt-1.5 text-sm text-mr-danger" role="alert">
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={`${selectId}-hint`} className="mt-1.5 text-sm text-mr-text-muted">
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
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          id={checkboxId}
          className={cn(
            "h-4 w-4 rounded border-mr-border-strong",
            "text-mr-brand-strong focus:ring-2 focus:ring-mr-focus focus:ring-offset-2",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            "checked:bg-mr-brand-strong checked:border-mr-brand-strong",
            className
          )}
          ref={ref}
          {...props}
        />
        <label htmlFor={checkboxId} className="text-sm text-mr-text cursor-pointer mt-0.5 leading-relaxed">
          {label}
          {hint && <span className="text-mr-text-muted ml-1">{hint}</span>}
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
      <label htmlFor={id} className="block text-caption text-mr-text-muted mb-1.5">
        {label}
        {required && <span className="text-mr-danger ml-1" aria-hidden="true">*</span>}
      </label>
      <div id={id}>{children}</div>
      {error && <p className="mt-1.5 text-sm text-mr-danger" role="alert">{error}</p>}
      {hint && !error && <p className="mt-1.5 text-sm text-mr-text-muted">{hint}</p>}
    </div>
  );
}