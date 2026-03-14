import { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function PageHeader({ description, action }: PageHeaderProps) {
  if (!description && !action) return null;
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      {action && (
        <div className="shrink-0 w-full sm:w-auto sm:ml-auto">
          {action}
        </div>
      )}
    </div>
  );
}
