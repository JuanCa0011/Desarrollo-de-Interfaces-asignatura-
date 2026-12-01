import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, input } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { IonBadge, IonButton, IonContent, IonFooter, IonHeader, IonIcon, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { checkmarkCircleOutline, close, closeCircleOutline } from 'ionicons/icons';
import { PackageDetail } from '../../models/package-detail.model';
import { PRIORITY_LABELS, STATUS_LABELS } from '../../models/package.labels';
import { PackageStatus, PackageStatusChange, WarehousePackage } from '../../models/package.model';

/**
 * Ficha técnica del envío (panel lateral). Presentacional: recibe datos por
 * input() y emite eventos; la página decide qué hacer con ellos.
 */
@Component({
  selector: 'app-package-detail',
  templateUrl: './package-detail.component.html',
  styleUrls: ['./package-detail.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonHeader, IonToolbar, IonContent, IonFooter, IonButton, IonIcon, IonBadge, DatePipe, DecimalPipe],
})
export class PackageDetailComponent {
  readonly package = input.required<WarehousePackage>();
  readonly detail = input<PackageDetail | undefined>(undefined);

  @Output() readonly statusChange = new EventEmitter<PackageStatusChange>();
  @Output() readonly closed = new EventEmitter<void>();

  readonly statusLabel = computed(() => STATUS_LABELS[this.package().status]);
  readonly priorityLabel = computed(() => PRIORITY_LABELS[this.package().priority]);
  readonly statusKey = computed(() => this.package().status.toLowerCase());
  readonly priorityKey = computed(() => this.package().priority.toLowerCase());
  readonly isInspected = computed(() => this.package().status === 'INSPECTED');
  readonly isRejected = computed(() => this.package().status === 'REJECTED');

  constructor() {
    addIcons({ checkmarkCircleOutline, close, closeCircleOutline });
  }

  toggleStatus(target: Exclude<PackageStatus, 'IN_TRANSIT'>): void {
    const newStatus: PackageStatus = this.package().status === target ? 'IN_TRANSIT' : target;
    this.statusChange.emit({ id: this.package().id, newStatus });
  }
}
