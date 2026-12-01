import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  EventEmitter,
  Output,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { IonBadge, IonButton, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  checkmark,
  checkmarkCircleOutline,
  closeCircleOutline,
  copyOutline,
  locationOutline,
  scaleOutline,
  timeOutline,
} from 'ionicons/icons';
import { PRIORITY_LABELS, STATUS_LABELS } from '../../models/package.labels';
import { PackageStatus, PackageStatusChange, WarehousePackage } from '../../models/package.model';

/**
 * Componente presentacional (dumb component): no inyecta servicios de datos.
 * Recibe el paquete por input() y comunica las acciones al padre mediante @Output.
 */
@Component({
  selector: 'app-package-card',
  templateUrl: './package-card.component.html',
  styleUrls: ['./package-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonBadge, IonButton, IonIcon, DatePipe, DecimalPipe],
})
export class PackageCardComponent {
  /** Paquete a representar (Signal input obligatorio). */
  readonly package = input.required<WarehousePackage>();

  /** Evento hacia el padre con el id y el nuevo estado. */
  @Output() readonly statusChange = new EventEmitter<PackageStatusChange>();

  /** Solicitud de apertura de la ficha técnica (emite el id). */
  @Output() readonly detailRequest = new EventEmitter<string>();

  readonly statusLabel = computed(() => STATUS_LABELS[this.package().status]);
  readonly priorityLabel = computed(() => PRIORITY_LABELS[this.package().priority]);
  readonly statusKey = computed(() => this.package().status.toLowerCase());
  readonly priorityKey = computed(() => this.package().priority.toLowerCase());
  readonly isInspected = computed(() => this.package().status === 'INSPECTED');
  readonly isRejected = computed(() => this.package().status === 'REJECTED');

  /** Feedback visual temporal tras copiar el código. */
  readonly copied = signal(false);
  private copyTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    addIcons({ checkmark, checkmarkCircleOutline, closeCircleOutline, copyOutline, locationOutline, scaleOutline, timeOutline });
    // Limpieza del temporizador al destruir el componente (evita fugas).
    inject(DestroyRef).onDestroy(() => clearTimeout(this.copyTimer));
  }

  /**
   * Marca el paquete con el estado indicado. Si ya tenía ese estado,
   * lo revierte a IN_TRANSIT (comportamiento toggle).
   */
  toggleStatus(target: Exclude<PackageStatus, 'IN_TRANSIT'>, event: Event): void {
    event.stopPropagation();
    const current = this.package().status;
    const newStatus: PackageStatus = current === target ? 'IN_TRANSIT' : target;
    this.statusChange.emit({ id: this.package().id, newStatus });
  }

  requestDetail(): void {
    this.detailRequest.emit(this.package().id);
  }

  async copyCode(event: Event): Promise<void> {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(this.package().trackingCode);
    } catch {
      return;
    }
    this.copied.set(true);
    clearTimeout(this.copyTimer);
    this.copyTimer = setTimeout(() => this.copied.set(false), 1500);
  }
}
