/**
 * Datos ampliados de la ficha técnica. Se modelan aparte para no alterar
 * la interfaz WarehousePackage exigida por el enunciado.
 */
export interface TimelineEvent {
  readonly time: string;
  readonly event: string;
  readonly done: boolean;
  readonly current?: boolean;
}

export interface PackageDetail {
  readonly packageId: string;
  readonly origin: string;
  readonly destination: string;
  readonly carrier: string;
  readonly dimensions: string;
  readonly content: string;
  readonly notes: string;
  readonly timeline: readonly TimelineEvent[];
}
