import { Injectable, computed, signal } from '@angular/core';
import { PackageDetail, TimelineEvent } from '../models/package-detail.model';
import { PackagePriority, PackageStatus, WarehousePackage } from '../models/package.model';

interface MockEntry {
  readonly trackingCode: string;
  readonly destinationHub: string;
  readonly weightKg: number;
  readonly priority: PackagePriority;
  readonly status: PackageStatus;
  readonly time: string;
  readonly origin: string;
  readonly destination: string;
  readonly carrier: string;
  readonly dimensions: string;
  readonly content: string;
  readonly notes: string;
  readonly timeline: readonly TimelineEvent[];
}

const MOCK: readonly MockEntry[] = [
  {
    trackingCode: 'LTK-1024-ES', destinationHub: 'Madrid - Coslada', weightKg: 12.5, priority: 'CRITICAL', status: 'IN_TRANSIT', time: '08:15',
    origin: 'Centro Logístico Madrid Sur', destination: 'Hub Aduanero Coslada (Nave 4)', carrier: 'Flota Express #M-04', dimensions: '60 × 40 × 35 cm',
    content: 'Componentes electrónicos de precisión', notes: 'Requiere verificación de precinto térmico antes de despacho.',
    timeline: [
      { time: '06:40', event: 'Admitido en origen Madrid Sur', done: true },
      { time: '07:50', event: 'Clasificación automatizada completada', done: true },
      { time: '08:15', event: 'En muelle de inspección Coslada', done: true, current: true },
      { time: 'Est. 11:00', event: 'Salida a reparto final', done: false },
    ],
  },
  {
    trackingCode: 'LTK-2048-ES', destinationHub: 'Barcelona - Zona Franca', weightKg: 3.2, priority: 'STANDARD', status: 'INSPECTED', time: '08:32',
    origin: 'Terminal El Prat Carga', destination: 'Consorci Zona Franca Sector B', carrier: 'Unidad Ruta #B-19', dimensions: '35 × 25 × 20 cm',
    content: 'Documentación certificada y muestras textiles', notes: 'Escáner RX sin anomalías. Etiquetado verificado correctamente.',
    timeline: [
      { time: '07:10', event: 'Recepción en terminal Barcelona', done: true },
      { time: '08:15', event: 'Control documental y pesaje OK', done: true },
      { time: '08:32', event: 'Inspección aprobada por operario', done: true, current: true },
    ],
  },
  {
    trackingCode: 'LTK-3317-ES', destinationHub: 'Valencia - Puerto', weightKg: 27.8, priority: 'LOW', status: 'REJECTED', time: '09:05',
    origin: 'Muelle Contenedores Levante', destination: 'Plataforma Logística Ribarroja', carrier: 'Transporte Pesado #V-02', dimensions: '80 × 60 × 55 cm',
    content: 'Suministros industriales paletizados', notes: 'Retenido: discrepancia de +1.4 kg respecto al manifiesto declarado.',
    timeline: [
      { time: '07:45', event: 'Descarga en terminal portuaria', done: true },
      { time: '08:50', event: 'Alerta en báscula dinámica', done: true },
      { time: '09:05', event: 'Rechazado en punto de control', done: true, current: true },
    ],
  },
  {
    trackingCode: 'LTK-4590-ES', destinationHub: 'Sevilla - Majarabique', weightKg: 1.1, priority: 'CRITICAL', status: 'IN_TRANSIT', time: '09:20',
    origin: 'Nodo Ferroviario Sur', destination: 'Centro Distribución Majarabique', carrier: 'Courier Urgente #S-11', dimensions: '25 × 18 × 10 cm',
    content: 'Instrumental médico calibrado', notes: 'Manipulación frágil. Prioridad máxima de liberación en cinta.',
    timeline: [
      { time: '08:05', event: 'Salida directa desde Sevilla Centro', done: true },
      { time: '09:20', event: 'En cola prioritaria de escáner', done: true, current: true },
      { time: 'Est. 10:45', event: 'Entrega hospitalaria programada', done: false },
    ],
  },
  {
    trackingCode: 'LTK-5172-ES', destinationHub: 'Zaragoza - PLAZA', weightKg: 8.4, priority: 'STANDARD', status: 'IN_TRANSIT', time: '09:47',
    origin: 'Aeropuerto Zaragoza Carga', destination: 'Plataforma Logística PLAZA Nave 12', carrier: 'Lanzadera Ebro #Z-07', dimensions: '50 × 40 × 30 cm',
    content: 'Repuestos automotrices OEM', notes: 'Pendiente de lectura de código de barras secundario.',
    timeline: [
      { time: '08:30', event: 'Ingreso en recinto PLAZA', done: true },
      { time: '09:47', event: 'Asignado a bahía de inspección 3', done: true, current: true },
      { time: 'Est. 12:15', event: 'Consolidación ruta norte', done: false },
    ],
  },
  {
    trackingCode: 'LTK-6603-ES', destinationHub: 'Bilbao - Arasur', weightKg: 15.0, priority: 'LOW', status: 'IN_TRANSIT', time: '10:02',
    origin: 'Puerto de Bilbao Santurtzi', destination: 'Parque Logístico Arasur', carrier: 'Ruta Cantábrico #BI-09', dimensions: '65 × 45 × 40 cm',
    content: 'Herramientas neumáticas y accesorios', notes: 'Embalaje reforzado con fleje metálico.',
    timeline: [
      { time: '08:55', event: 'Tránsito corredor AP-68', done: true },
      { time: '10:02', event: 'Recepcionado en Arasur Gate 2', done: true, current: true },
      { time: 'Est. 13:30', event: 'Almacenaje temporal', done: false },
    ],
  },
  {
    trackingCode: 'LTK-7781-ES', destinationHub: 'Málaga - Guadalhorce', weightKg: 4.6, priority: 'STANDARD', status: 'INSPECTED', time: '10:30',
    origin: 'Polígono Industrial Guadalhorce', destination: 'Hub Costa del Sol', carrier: 'Furgón Urbano #MA-14', dimensions: '40 × 30 × 25 cm',
    content: 'Equipamiento de telecomunicaciones', notes: 'Verificación rutinaria antes de embarque regional.',
    timeline: [
      { time: '09:40', event: 'Recogida en almacén proveedor', done: true },
      { time: '10:30', event: 'Inspección aprobada en cinta', done: true, current: true },
      { time: 'Est. 13:00', event: 'Distribución provincial', done: false },
    ],
  },
];

const ENTRIES = MOCK.map((m) => ({ id: crypto.randomUUID(), ...m }));

const INITIAL_PACKAGES: readonly WarehousePackage[] = ENTRIES.map((e) => ({
  id: e.id,
  trackingCode: e.trackingCode,
  destinationHub: e.destinationHub,
  weightKg: e.weightKg,
  priority: e.priority,
  status: e.status,
  timestamp: new Date(`2026-11-25T${e.time}:00`),
}));

const DETAILS: ReadonlyMap<string, PackageDetail> = new Map(
  ENTRIES.map((e): [string, PackageDetail] => [
    e.id,
    {
      packageId: e.id,
      origin: e.origin,
      destination: e.destination,
      carrier: e.carrier,
      dimensions: e.dimensions,
      content: e.content,
      notes: e.notes,
      timeline: e.timeline,
    },
  ]),
);

/**
 * Capa de datos (Model en MVVM). Mantiene el estado en una Signal privada
 * escribible y sólo expone una vista de solo lectura. Todas las mutaciones
 * crean un nuevo array (inmutabilidad), nunca modifican el existente.
 */
@Injectable({ providedIn: 'root' })
export class PackageService {
  private readonly _packages = signal<readonly WarehousePackage[]>(INITIAL_PACKAGES);

  /** Estado público de solo lectura. */
  readonly packages = this._packages.asReadonly();

  /** Recuento derivado por estado (se recalcula sólo cuando cambia la lista). */
  readonly statusCounts = computed<Readonly<Record<PackageStatus, number>>>(() => {
    const counts: Record<PackageStatus, number> = { IN_TRANSIT: 0, INSPECTED: 0, REJECTED: 0 };
    for (const p of this._packages()) counts[p.status]++;
    return counts;
  });

  readonly total = computed(() => this._packages().length);

  /** Actualiza el estado de un paquete de forma inmutable. */
  updateStatus(id: string, newStatus: PackageStatus): void {
    this._packages.update((list) => list.map((p) => (p.id === id ? { ...p, status: newStatus } : p)));
  }

  getDetail(id: string): PackageDetail | undefined {
    return DETAILS.get(id);
  }
}
