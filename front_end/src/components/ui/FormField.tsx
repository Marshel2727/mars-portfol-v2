"use client";

import { ReactNode, useId } from "react";

export interface FormFieldControlProps {
  id: string;
  "aria-describedby"?: string;
}

export interface FormFieldProps {
  label: ReactNode;
  helperText?: ReactNode;
  className?: string;
  labelClassName?: string;
  helperClassName?: string;
  id?: string;
  children: (controlProps: FormFieldControlProps) => ReactNode;
}

export function FormField({
  label,
  helperText,
  className,
  labelClassName = "mb-1 block text-sm font-medium",
  helperClassName = "mt-1 text-xs text-editorial-muted",
  id,
  children,
}: FormFieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const helperId = helperText ? `${controlId}-help` : undefined;

  const controlProps: FormFieldControlProps = helperId
    ? { id: controlId, "aria-describedby": helperId }
    : { id: controlId };

  return (
    <div className={className}>
      <label htmlFor={controlId} className={labelClassName}>
        {label}
      </label>
      {children(controlProps)}
      {helperText && (
        <p id={helperId} className={helperClassName}>
          {helperText}
        </p>
      )}
    </div>
  );
}

export default FormField;
