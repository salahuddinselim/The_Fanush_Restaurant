# Graph Report - restaurant-site  (2026-12-01)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 599 nodes · 1060 edges · 48 communities (35 shown, 13 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 30 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `be6efcf7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- models.py
- options
- schemas.py
- HomeComponent
- dependencies
- User
- devDependencies
- GalleryManagerComponent
- MenuManagerComponent
- markdown_sections.py
- common.ps1
- BusinessHour
- frontend
- home.component.ts
- api.service.ts
- SecurityTests
- ApiService
- admin-shell.component.ts
- config-manager.component.ts
- AuthService
- dashboard.component.spec.ts
- ReservationsComponent
- create_review
- unhandled_exception
- DashboardComponent
- MenuCategory
- ReviewsComponent
- login.component.spec.ts
- create-new-feature.ps1
- AppComponent
- api.config.ts
- CorsConfigTests
- MenuItem
- .onEscapeKey
- start.cjs

## God Nodes (most connected - your core abstractions)
1. `HomeComponent` - 67 edges
2. `ApiService` - 56 edges
3. `User` - 23 edges
4. `MenuManagerComponent` - 18 edges
5. `AuthService` - 17 edges
6. `Base` - 15 edges
7. `AdminShellComponent` - 14 edges
8. `GalleryManagerComponent` - 14 edges
9. `SecurityTests` - 13 edges
10. `login()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `BusinessHour` --inherits--> `Base`  [EXTRACTED]
  backend/app/models.py → backend/app/database.py
- `User` --inherits--> `Base`  [EXTRACTED]
  backend/app/models.py → backend/app/database.py
- `create_category()` --calls--> `MenuCategory`  [EXTRACTED]
  backend/app/routers/menu.py → backend/app/models.py
- `create_item()` --calls--> `MenuItem`  [EXTRACTED]
  backend/app/routers/menu.py → backend/app/models.py
- `create_reservation()` --calls--> `Reservation`  [EXTRACTED]
  backend/app/routers/reservations.py → backend/app/models.py

## Import Cycles
- None detected.

## Communities (48 total, 13 thin omitted)

### Community 0 - "models.py"
Cohesion: 0.06
Nodes (62): create_access_token(), decode_token(), get_current_user(), hash_password(), _load_secret(), _password_bytes(), Session, Fail closed: never generate an ephemeral signing key at runtime. (+54 more)

### Community 1 - "options"
Cohesion: 0.07
Nodes (36): build, extract-i18n, serve, test, builder, configurations, defaultConfiguration, options (+28 more)

### Community 2 - "schemas.py"
Cohesion: 0.09
Nodes (34): get_hours(), get, put, Session, update_hour(), create_reservation(), limit, post (+26 more)

### Community 4 - "dependencies"
Cohesion: 0.07
Nodes (29): @angular/common, @angular/compiler, @angular/core, @angular/forms, @angular/platform-browser, @angular/router, dependencies, @angular/common (+21 more)

### Community 5 - "User"
Cohesion: 0.16
Nodes (25): User, create_category(), create_item(), delete_category(), delete_item(), get_all_categories(), get_categories(), get_items() (+17 more)

### Community 6 - "devDependencies"
Cohesion: 0.09
Nodes (23): @angular/cli, @angular/compiler-cli, @angular-devkit/build-angular, devDependencies, @angular/cli, @angular/compiler-cli, @angular-devkit/build-angular, jasmine-core (+15 more)

### Community 7 - "GalleryManagerComponent"
Cohesion: 0.15
Nodes (5): GalleryManagerComponent, buildApiSpy(), makeImages(), Component, GalleryImage

### Community 9 - "markdown_sections.py"
Cohesion: 0.16
Nodes (15): field_validator, _anchor(), _link_labels(), _main(), Bounded Markdown section replacement, also shipped with standalone helpers., Replace one ATX section body without rewriting any surrounding text., A section selector did not identify exactly one eligible heading., Validate opt-in selector metadata without silently changing strategies. (+7 more)

### Community 10 - "common.ps1"
Cohesion: 0.21
Nodes (13): Find-SpecifyRoot(), Format-SpecKitCommand(), Get-CurrentBranch(), Get-FeaturePathsEnv(), Get-InvokeSeparator(), Get-NormalizedPriority(), Get-Python3Command(), Get-RepoRoot() (+5 more)

### Community 11 - "BusinessHour"
Cohesion: 0.17
Nodes (6): DAYS, HoursManagerComponent, buildApiSpy(), makeHours(), Component, BusinessHour

### Community 12 - "frontend"
Cohesion: 0.13
Nodes (14): cli, analytics, prefix, projectType, root, schematics, sourceRoot, newProjectRoot (+6 more)

### Community 13 - "home.component.ts"
Cohesion: 0.20
Nodes (7): Review, DAYS, DEFAULT_MENU_IMAGE, MENU_IMAGES, IconComponent, Component, Input

### Community 14 - "api.service.ts"
Cohesion: 0.24
Nodes (4): routes, authInterceptor(), API_URL, ReviewCreate

### Community 18 - "config-manager.component.ts"
Cohesion: 0.23
Nodes (5): ConfigManagerComponent, buildApiSpy(), makeConfig(), Component, Config

### Community 19 - "AuthService"
Cohesion: 0.21
Nodes (4): authGuard(), runGuard(), AuthService, Injectable

### Community 20 - "dashboard.component.spec.ts"
Cohesion: 0.20
Nodes (6): MOCK_CATEGORIES, MOCK_GALLERY, MOCK_RESERVATIONS, buildApiSpy(), makeReservations(), Reservation

### Community 22 - "create_review"
Cohesion: 0.24
Nodes (10): create_review(), delete_review(), get_reviews(), delete, get, limit, post, Request (+2 more)

### Community 23 - "unhandled_exception"
Cohesion: 0.28
Nodes (9): add_security_headers(), global_rate_limit(), Request, Response, unhandled_exception(), Exception, exception_handler, JSONResponse (+1 more)

### Community 25 - "MenuCategory"
Cohesion: 0.25
Nodes (5): buildApiSpy(), makeCategories(), MenuCategory, MOCK_CATEGORIES, MOCK_HOURS

### Community 27 - "login.component.spec.ts"
Cohesion: 0.29
Nodes (4): LoginComponent, TOKEN_RESPONSE, TokenResponse, Component

### Community 29 - "create-new-feature.ps1"
Cohesion: 0.39
Nodes (4): ConvertTo-AsciiLower(), ConvertTo-CleanBranchName(), ConvertTo-UnicodeWords(), Get-BranchName()

### Community 30 - "AppComponent"
Cohesion: 0.47
Nodes (3): AppComponent, Component, appConfig

## Knowledge Gaps
- **69 isolated node(s):** `ReviewCreate`, `TokenResponse`, `Window`, `builder`, `defaultConfiguration` (+64 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `HomeComponent` connect `HomeComponent` to `MenuItem`, `.onEscapeKey`, `.ratingCount`, `GalleryManagerComponent`, `BusinessHour`, `home.component.ts`, `config-manager.component.ts`, `MenuCategory`, `.scheduleCatObserverRefresh`, `.resolveImageUrl`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Why does `ApiService` connect `ApiService` to `GalleryManagerComponent`, `MenuManagerComponent`, `BusinessHour`, `home.component.ts`, `api.service.ts`, `admin-shell.component.ts`, `config-manager.component.ts`, `dashboard.component.spec.ts`, `ReservationsComponent`, `DashboardComponent`, `MenuCategory`, `ReviewsComponent`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **What connects `ReviewCreate`, `TokenResponse`, `Window` to the rest of the system?**
  _69 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `models.py` be split into smaller, more focused modules?**
  _Cohesion score 0.058544303797468354 - nodes in this community are weakly interconnected._
- **Should `options` be split into smaller, more focused modules?**
  _Cohesion score 0.06825396825396825 - nodes in this community are weakly interconnected._
- **Should `schemas.py` be split into smaller, more focused modules?**
  _Cohesion score 0.09243697478991597 - nodes in this community are weakly interconnected._
- **Should `HomeComponent` be split into smaller, more focused modules?**
  _Cohesion score 0.06060606060606061 - nodes in this community are weakly interconnected._