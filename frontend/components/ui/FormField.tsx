"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { AlertCircle } from "lucide-react";

export interface FormFieldProps {
  label?: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: React.ReactElement;
  className?: string;
}

const FormField = React.forwardRef<HTMLDivElement, FormFieldProps>(
  ({ label, description, error, required, children, className }, ref) => {
    const childId = children.props.id || `field-${Math.random().toString(36).substr(2, 9)}`;
    const descriptionId = description ? `${childId}-description` : undefined;
    const errorId = error ? `${childId}-error` : undefined;

    // Clone the child element to add necessary props
    const enhancedChild = React.cloneElement(children, {
      id: childId,
      'aria-describedby': [descriptionId, errorId].filter(Boolean).join(' ') || undefined,
      'aria-invalid': error ? 'true' : undefined,
      variant: error ? 'error' : children.props.variant,
    });

    return (
      <div ref={ref} className={cn("space-y-2", className)}>
        {label && (
          <label
            htmlFor={childId}
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-foreground"
          >
            {label}
            {required && <span className="text-danger ml-1" aria-label="required">*</span>}
          </label>
        )}
        
        {description && (
          <p
            id={descriptionId}
            className="text-sm text-foreground-secondary"
          >
            {description}
          </p>
        )}
        
        {enhancedChild}
        
        {error && (
          <div
            id={errorId}
            className="flex items-center gap-2 text-sm text-danger"
            role="alert"
            aria-live="polite"
          >
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    );
  }
);

FormField.displayName = "FormField";

export { FormField };