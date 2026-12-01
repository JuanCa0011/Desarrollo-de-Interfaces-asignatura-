// Definiciones Mermaid de todos los diagramas de la memoria.
export const diagrams = {
  'g-01-arquitectura': `
flowchart LR
  subgraph V["VISTA · plantillas (.html)"]
    direction TB
    V1["home.page.html<br/>@for · @if · @empty"]
    V2["package-card.component.html"]
    V3["package-detail.component.html"]
  end
  subgraph VM["VIEWMODEL"]
    direction TB
    H["HomePage<br/>signal() · computed()<br/>manejadores de eventos"]
  end
  subgraph C["COMPONENTES PRESENTACIONALES"]
    direction TB
    PC["PackageCardComponent<br/>input() · @Output()"]
    PD["PackageDetailComponent<br/>input() · @Output()"]
  end
  subgraph M["MODELO · datos y reglas"]
    direction TB
    S["PackageService<br/>signal privada · asReadonly()"]
    I["WarehousePackage<br/>PackageDetail · tipos literales"]
  end
  V1 -- "binding" --> H
  V2 -- "binding" --> PC
  V3 -- "binding" --> PD
  PC -- "statusChange / detailRequest" --> H
  PD -- "statusChange / closed" --> H
  H -- "inject()" --> S
  S -- "tipado con" --> I
  classDef v fill:#eef2ff,stroke:#6366f1,color:#1e1b4b
  classDef vm fill:#ecfeff,stroke:#0891b2,color:#083344
  classDef c fill:#f0fdf4,stroke:#16a34a,color:#052e16
  classDef m fill:#fff7ed,stroke:#ea580c,color:#431407
  class V1,V2,V3 v
  class H vm
  class PC,PD c
  class S,I m
`,
  'g-02-arbol': `
flowchart TD
  A["AppComponent<br/>ion-app"] --> R["ion-router-outlet"]
  R --> H["HomePage (/home)"]
  H --> HD["ion-header"]
  HD --> TB["ion-toolbar"]
  TB --> T["ion-title"]
  TB --> SEL["ion-select<br/>(filtro prioridad)"]
  H --> CT["ion-content"]
  CT --> K["KPIs × 4"]
  CT --> SB["ion-searchbar"]
  CT --> PL["Filtros de estado<br/>(button aria-pressed)"]
  CT --> L["ion-list"]
  L --> F{"@for pkg"}
  F --> IS["ion-item-sliding"]
  IS --> IT["ion-item"]
  IT --> CARD["app-package-card"]
  IS --> IO["ion-item-options<br/>Aprobar / Rechazar"]
  F -.->|"@empty"| E["Estado vacío"]
  CT --> MO["ion-modal (drawer)"]
  MO --> DET["app-package-detail"]
  classDef own fill:#4f46e5,stroke:#312e81,color:#fff
  classDef ion fill:#f1f5f9,stroke:#64748b,color:#0f172a
  class H,CARD,DET own
  class HD,TB,T,SEL,CT,SB,L,IS,IT,IO,MO,R,A ion
`,
  'g-03-clases': `
%%{init: {'themeVariables': {'fontSize': '14px'}}}%%
classDiagram
  direction LR
  class WarehousePackage {
    <<interface>>
    +id: string
    +trackingCode: string
    +destinationHub: string
    +weightKg: number
    +priority: PackagePriority
    +status: PackageStatus
    +timestamp: Date
  }
  class PackageDetail {
    <<interface>>
    +packageId: string
    +origin: string
    +carrier: string
    +timeline: TimelineEvent[]
  }
  class PackageService {
    -_packages: WritableSignal
    +packages: Signal
    +statusCounts: Signal
    +total: Signal
    +updateStatus(id, newStatus) void
    +getDetail(id) PackageDetail
  }
  class HomePage {
    +searchTerm: WritableSignal
    +priorityFilter: WritableSignal
    +statusFilter: WritableSignal
    +filteredPackages: Signal
    +onStatusChange(event) void
    +openDetail(id) void
  }
  class PackageCardComponent {
    +package: InputSignal
    +statusChange: EventEmitter
    +detailRequest: EventEmitter
    +toggleStatus(target, event) void
    +copyCode(event) Promise
  }
  class PackageDetailComponent {
    +package: InputSignal
    +detail: InputSignal
    +statusChange: EventEmitter
    +closed: EventEmitter
  }
  PackageService "1" o-- "*" WarehousePackage : gestiona
  PackageService ..> PackageDetail : expone
  HomePage --> PackageService : inject()
  HomePage *-- PackageCardComponent : @for
  HomePage *-- PackageDetailComponent : ion-modal
  PackageCardComponent ..> WarehousePackage : input()
  PackageDetailComponent ..> PackageDetail : input()
`,
  'g-04-signals': `
flowchart LR
  P[("_packages<br/>signal privada")] --> PR["packages<br/>asReadonly()"]
  P --> SC["statusCounts<br/>computed()"]
  P --> TT["total<br/>computed()"]
  ST(["searchTerm<br/>signal()"]) --> FP
  PF(["priorityFilter<br/>signal()"]) --> FP
  SF(["statusFilter<br/>signal()"]) --> FP
  PR --> FP["filteredPackages<br/>computed()"]
  SI(["selectedId<br/>signal()"]) --> SP["selectedPackage<br/>computed()"]
  PR --> SP
  FP --> V1["Lista @for<br/>KPI 'en vista'"]
  SC --> V2["KPIs · contadores<br/>de filtros"]
  TT --> V2
  SP --> V3["Ficha técnica<br/>(ion-modal)"]
  classDef w fill:#fef3c7,stroke:#d97706,color:#451a03
  classDef c fill:#e0e7ff,stroke:#4f46e5,color:#1e1b4b
  classDef v fill:#dcfce7,stroke:#16a34a,color:#052e16
  class P,ST,PF,SF,SI w
  class PR,SC,TT,FP,SP c
  class V1,V2,V3 v
`,
  'g-05-secuencia': `
sequenceDiagram
  autonumber
  actor O as Operario
  participant C as PackageCard
  participant H as HomePage
  participant S as PackageService
  participant G as Signals / computed
  participant T as ion-toast
  O->>C: Pulsa ✓ (checkmark-circle-outline)
  C->>C: toggleStatus('INSPECTED')
  C-->>H: statusChange.emit({ id, newStatus })
  H->>S: updateStatus(id, 'INSPECTED')
  S->>G: _packages.update(list => list.map(...))
  G-->>H: filteredPackages · statusCounts invalidados
  H-->>O: Re-render (OnPush) de tarjeta y KPIs
  H->>T: showUndoToast(code, prev)
  O->>T: Pulsa «Deshacer»
  T->>S: updateStatus(id, prev)
  S->>G: nuevo array inmutable
  G-->>O: La interfaz vuelve al estado anterior
`,
  'g-06-estados': `
stateDiagram-v2
  direction TB
  [*] --> IN_TRANSIT : recepción en cinta
  IN_TRANSIT --> INSPECTED : ✓ Aprobar
  IN_TRANSIT --> REJECTED : ✕ Rechazar
  INSPECTED --> IN_TRANSIT : ✓ de nuevo (revertir)
  REJECTED --> IN_TRANSIT : ✕ de nuevo (revertir)
  INSPECTED --> REJECTED : ✕ Rechazar
  REJECTED --> INSPECTED : ✓ Aprobar
`,
  'g-07-binding': `
flowchart LR
  subgraph TS["Componente (TypeScript)"]
    A["pkg.trackingCode"]
    B["statusKey()"]
    D["toggleStatus()"]
    E["searchTerm()"]
  end
  subgraph HT["Plantilla (HTML)"]
    A2["{{ pkg.trackingCode }}"]
    B2["[class]='status-' + statusKey()"]
    D2["(click)='toggleStatus(...)'"]
    E2["[value]='searchTerm()'<br/>(ionInput)='onSearch(...)'"]
  end
  A -- "Interpolación" --> A2
  B -- "Property binding" --> B2
  D2 -- "Event binding" --> D
  E <-- "Bidireccional<br/>(signal + evento)" --> E2
`,
  'g-08-rxjs-ia': `
flowchart TB
  subgraph PIPE["Pipeline propuesto por la IA"]
    direction LR
    IN["(ionInput)<br/>event: any"] --> SUB["Subject&lt;string&gt;"] --> DT["debounceTime(300)"] --> DC["distinctUntilChanged()"] --> SM["switchMap(term =><br/>of(filtrar(term)))"] --> SS[".subscribe(r =><br/>this.filtered = r)"]
  end
  SS --> LEAK["① Sin takeUntilDestroyed:<br/>la suscripción sobrevive<br/>al componente (fuga)"]
  SS --> CD["② Asigna un campo plano:<br/>en app zoneless la vista<br/>no se actualiza"]
  SS --> ANY["③ filtered: any[]<br/>pierde el tipado estricto"]
  SS --> OLD["④ Filtra una instantánea:<br/>estado obsoleto al<br/>aprobar/rechazar"]
  classDef bad fill:#fee2e2,stroke:#dc2626,color:#450a0a
  class LEAK,CD,ANY,OLD bad
`,
  'g-09-fuga': `
sequenceDiagram
  participant U as Router / Ionic
  participant C as HomePage (instancia 1)
  participant R as Subject + pipe RxJS
  U->>C: crea componente
  C->>R: subscribe() en ngOnInit
  Note over C,R: Suscripción activa
  U->>C: destruye componente (navegación)
  Note over R: Sin unsubscribe: el Subject<br/>conserva la referencia al callback
  R-->>C: Callback sigue vivo → C no se libera (fuga)
  U->>C: crea instancia 2
  C->>R: nueva suscripción (se acumulan)
  Note over U,R: Con takeUntilDestroyed() o Signals<br/>la limpieza es automática al destruir
`,
  'g-10-signals-final': `
flowchart LR
  IN["ion-searchbar<br/>[debounce]=250"] -- "(ionInput)" --> SET["searchTerm.set(value)"]
  PF["ion-select"] -- "(ionChange)" --> SET2["priorityFilter.set()"]
  PILL["Filtros estado"] -- "(click)" --> SET3["statusFilter.set()"]
  SET --> CMP["filteredPackages = computed(...)"]
  SET2 --> CMP
  SET3 --> CMP
  SRV["packageService.packages()"] --> CMP
  CMP --> TPL["@for (pkg of filteredPackages();<br/>track pkg.id)"]
  OK{{"Sin subscribe():<br/>nada que cancelar,<br/>cero fugas"}}
  CMP -.-> OK
  classDef good fill:#dcfce7,stroke:#16a34a,color:#052e16
  class OK good
`,
  'g-11-a11y-proceso': `
flowchart LR
  L1["Lighthouse inicial<br/><b>94/100</b>"] --> AX["Revisión ampliada<br/>axe-core + teclado"]
  AX --> D["6 incidencias<br/>identificadas"]
  D --> F["Correcciones<br/>HTML semántico · ARIA · CSS"]
  F --> RE["Re-auditoría axe<br/>0 fallos WCAG"]
  RE --> L2["Lighthouse final<br/><b>100/100</b>"]
  classDef a fill:#fef3c7,stroke:#d97706,color:#451a03
  classDef b fill:#dcfce7,stroke:#16a34a,color:#052e16
  class L1,D a
  class RE,L2 b
`,
  'g-12-capas-estilo': `
flowchart LR
  G["global.scss<br/>variables --ion-* · tema oscuro<br/>modal, popover, toast, foco"] --> H["home.page.scss<br/>KPIs · filtros · grid"]
  G --> C["package-card.component.scss<br/>tarjeta · insignias · botones"]
  G --> D["package-detail.component.scss<br/>panel lateral · timeline"]
  H -. "encapsulación<br/>emulada" .- C
  C -. " " .- D
`,
};
