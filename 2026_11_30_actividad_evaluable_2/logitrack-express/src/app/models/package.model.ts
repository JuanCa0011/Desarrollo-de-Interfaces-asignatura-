/** Prioridad logística de un paquete. */
export type PackagePriority = 'CRITICAL' | 'STANDARD' | 'LOW';

/** Estado del paquete en la cinta transportadora. */
export type PackageStatus = 'IN_TRANSIT' | 'INSPECTED' | 'REJECTED';

/** Paquete recibido en el almacén de LogiTrack Express. */
export interface WarehousePackage {
  readonly id: string; // UUID
  readonly trackingCode: string; // Formato LTK-XXXX-ES
  readonly destinationHub: string;
  readonly weightKg: number;
  readonly priority: PackagePriority;
  readonly status: PackageStatus;
  readonly timestamp: Date;
}

/** Evento emitido por el componente de tarjeta al cambiar el estado. */
export interface PackageStatusChange {
  id: string;
  newStatus: PackageStatus;
}

/** Valor del filtro de prioridad ('ALL' = sin filtro). */
export type PriorityFilter = PackagePriority | 'ALL';

/** Valor del filtro rápido por estado ('ALL' = sin filtro). */
export type StatusFilter = PackageStatus | 'ALL';
