import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon";

// White rounded panel used for every block on the dashboard.
export function Card({
  className = "",
  children,
  id,
  label,
}: {
  className?: string;
  children: ReactNode;
  id?: string;
  label?: string;
}) {
  return (
    <section aria-label={label} className={`card ${className}`} id={id}>
      {children}
    </section>
  );
}

// Card title with an optional subtitle and a small link button on the right.
export function CardHead({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: { label: string; href: string; icon?: IconName };
}) {
  return (
    <header className="card-head">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action && (
        <Link className="btn btn-sm" href={action.href}>
          {action.icon && <Icon name={action.icon} />}
          <span>{action.label}</span>
        </Link>
      )}
    </header>
  );
}
