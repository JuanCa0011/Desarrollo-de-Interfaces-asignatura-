import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import {
  Animation,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonList,
  IonModal,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  IonButton,
  ToastController,
  createAnimation,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  checkmarkCircleOutline,
  closeCircleOutline,
  cubeOutline,
  funnelOutline,
  informationCircleOutline,
  layersOutline,
  searchOutline,
  timeOutline,
} from 'ionicons/icons';
import { PackageCardComponent } from '../components/package-card/package-card.component';
import { PackageDetailComponent } from '../components/package-detail/package-detail.component';
import { STATUS_LABELS } from '../models/package.labels';
import {
  PackageStatus,
  PackageStatusChange,
  PriorityFilter,
  StatusFilter,
  WarehousePackage,
} from '../models/package.model';
import { PackageService } from '../services/package.service';

interface StatusPill {
  readonly value: StatusFilter;
  readonly label: string;
}

/** Animación de entrada del panel lateral: desliza desde la derecha. */
const drawerEnter = (baseEl: HTMLElement): Animation => {
  const root: ParentNode = baseEl.shadowRoot ?? baseEl;
  const backdrop = createAnimation()
    .addElement(root.querySelector('ion-backdrop') ?? [])
    .fromTo('opacity', '0.01', 'var(--backdrop-opacity)');
  const wrapper = createAnimation()
    .addElement(root.querySelector('.modal-wrapper') ?? [])
    .keyframes([
      { offset: 0, opacity: '1', transform: 'translateX(100%)' },
      { offset: 1, opacity: '1', transform: 'translateX(0)' },
    ]);
  return createAnimation()
    .addElement(baseEl)
    .easing('cubic-bezier(0.16, 1, 0.3, 1)')
    .duration(350)
    .addAnimation([backdrop, wrapper]);
};

const drawerLeave = (baseEl: HTMLElement): Animation => drawerEnter(baseEl).direction('reverse');

/**
 * ViewModel de la vista principal: expone estado derivado (computed) a la plantilla
 * y delega las mutaciones en PackageService.
 */
@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKeydown($event)' },
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonList,
    IonItem,
    IonItemSliding,
    IonItemOptions,
    IonItemOption,
    IonIcon,
    IonButton,
    IonModal,
    PackageCardComponent,
    PackageDetailComponent,
  ],
})
export class HomePage {
  private readonly packageService = inject(PackageService);
  private readonly toastCtrl = inject(ToastController);
  private activeToast: HTMLIonToastElement | undefined;

  private readonly searchbar = viewChild.required(IonSearchbar);

  // ---------- Estado de la vista ----------
  readonly searchTerm = signal<string>('');
  readonly priorityFilter = signal<PriorityFilter>('ALL');
  readonly statusFilter = signal<StatusFilter>('ALL');
  readonly selectedId = signal<string | null>(null);
  readonly drawerOpen = signal(false);

  readonly drawerEnter = drawerEnter;
  readonly drawerLeave = drawerLeave;

  readonly statusPills: readonly StatusPill[] = [
    { value: 'ALL', label: 'Todos' },
    { value: 'IN_TRANSIT', label: STATUS_LABELS.IN_TRANSIT },
    { value: 'INSPECTED', label: STATUS_LABELS.INSPECTED },
    { value: 'REJECTED', label: STATUS_LABELS.REJECTED },
  ];

  // ---------- Estado derivado (computed) ----------
  readonly counts = this.packageService.statusCounts;
  readonly total = this.packageService.total;

  /** Lista filtrada: se recalcula sólo cuando cambian sus dependencias. */
  readonly filteredPackages = computed<readonly WarehousePackage[]>(() => {
    const term = this.searchTerm().trim().toUpperCase();
    const priority = this.priorityFilter();
    const status = this.statusFilter();
    return this.packageService
      .packages()
      .filter(
        (p) =>
          (priority === 'ALL' || p.priority === priority) &&
          (status === 'ALL' || p.status === status) &&
          (term === '' ||
            p.trackingCode.toUpperCase().includes(term) ||
            p.destinationHub.toUpperCase().includes(term)),
      );
  });

  readonly hasActiveFilters = computed(
    () => this.searchTerm() !== '' || this.priorityFilter() !== 'ALL' || this.statusFilter() !== 'ALL',
  );

  readonly selectedPackage = computed(() => {
    const id = this.selectedId();
    return id ? this.packageService.packages().find((p) => p.id === id) : undefined;
  });

  readonly selectedDetail = computed(() => {
    const id = this.selectedId();
    return id ? this.packageService.getDetail(id) : undefined;
  });

  constructor() {
    addIcons({
      checkmarkCircleOutline,
      closeCircleOutline,
      cubeOutline,
      funnelOutline,
      informationCircleOutline,
      layersOutline,
      searchOutline,
      timeOutline,
    });
  }

  countFor(filter: StatusFilter): number {
    return filter === 'ALL' ? this.total() : this.counts()[filter];
  }

  // ---------- Manejadores de eventos ----------
  onSearch(value: string | null | undefined): void {
    this.searchTerm.set(value ?? '');
  }

  onPriorityChange(value: PriorityFilter): void {
    this.priorityFilter.set(value);
  }

  onStatusFilter(value: StatusFilter): void {
    this.statusFilter.set(value);
  }

  resetFilters(): void {
    this.searchTerm.set('');
    this.priorityFilter.set('ALL');
    this.statusFilter.set('ALL');
  }

  /** Recibe el evento del componente hijo y actualiza el estado global. */
  onStatusChange(event: PackageStatusChange, sliding?: IonItemSliding): void {
    const pkg = this.packageService.packages().find((p) => p.id === event.id);
    if (!pkg || pkg.status === event.newStatus) return;
    const previous = pkg.status;
    this.packageService.updateStatus(event.id, event.newStatus);
    void sliding?.close();
    void this.showUndoToast(pkg.trackingCode, event.id, event.newStatus, previous);
  }

  openDetail(id: string): void {
    this.selectedId.set(id);
    this.drawerOpen.set(true);
  }

  closeDetail(): void {
    this.drawerOpen.set(false);
  }

  onDrawerDismissed(): void {
    this.drawerOpen.set(false);
    this.selectedId.set(null);
  }

  /** Atajo de teclado: "/" o Ctrl+K enfoca el buscador. */
  onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const typing = !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    const isShortcut = event.key === '/' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k');
    if (isShortcut && !typing && !this.drawerOpen()) {
      event.preventDefault();
      void this.searchbar().setFocus();
    }
  }

  private async showUndoToast(
    code: string,
    id: string,
    newStatus: PackageStatus,
    previous: PackageStatus,
  ): Promise<void> {
    await this.activeToast?.dismiss();
    const toast = await this.toastCtrl.create({
      message: `${code} · Marcado como ${STATUS_LABELS[newStatus]}`,
      duration: 4500,
      position: 'bottom',
      cssClass: ['lt-toast', `lt-toast-${newStatus.toLowerCase()}`],
      icon: newStatus === 'INSPECTED' ? 'checkmark-circle-outline' : newStatus === 'REJECTED' ? 'close-circle-outline' : 'time-outline',
      buttons: [
        {
          text: 'Deshacer',
          role: 'cancel',
          handler: () => this.packageService.updateStatus(id, previous),
        },
      ],
    });
    this.activeToast = toast;
    await toast.present();
  }
}
