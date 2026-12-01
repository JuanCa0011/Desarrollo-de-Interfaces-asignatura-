import { PackagePriority, PackageStatus } from './package.model';

export const STATUS_LABELS: Readonly<Record<PackageStatus, string>> = {
  IN_TRANSIT: 'En tránsito',
  INSPECTED: 'Inspeccionado',
  REJECTED: 'Rechazado',
};

export const PRIORITY_LABELS: Readonly<Record<PackagePriority, string>> = {
  CRITICAL: 'Prioridad Crítica',
  STANDARD: 'Prioridad Estándar',
  LOW: 'Prioridad Baja',
};
