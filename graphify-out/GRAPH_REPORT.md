# Graph Report - WEB2025-26  (2026-12-28)

## Corpus Check
- 81 files · ~2,532,336 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 175 nodes · 124 edges · 10 communities detected
- Extraction: 78% EXTRACTED · 22% INFERRED · 0% AMBIGUOUS · INFERRED: 27 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 42|Community 42]]

## God Nodes (most connected - your core abstractions)
1. `useAdminAuth()` - 22 edges
2. `getDefaultAdminRoute()` - 6 edges
3. `AdminLogin()` - 4 edges
4. `AdminHomeRedirect()` - 3 edges
5. `AdminShell()` - 3 edges
6. `Header()` - 3 edges
7. `MobileMenu()` - 3 edges
8. `EventRegistration()` - 3 edges
9. `MemberPortal()` - 3 edges
10. `ThemeToggle()` - 2 edges

## Surprising Connections (you probably didn't know these)
- `useAdminAuth()` --calls--> `CalendarPage()`  [INFERRED]
  src\context\AdminAuthContext.jsx → src\pages\Admin\CalendarPage.jsx
- `useAdminAuth()` --calls--> `CreateEvent()`  [INFERRED]
  src\context\AdminAuthContext.jsx → src\pages\Admin\CreateEvent.jsx
- `useAdminAuth()` --calls--> `AdminDashboard()`  [INFERRED]
  src\context\AdminAuthContext.jsx → src\pages\Admin\Dashboard.jsx
- `useAdminAuth()` --calls--> `EditEvent()`  [INFERRED]
  src\context\AdminAuthContext.jsx → src\pages\Admin\EditEvent.jsx
- `useAdminAuth()` --calls--> `TechnicalDashboard()`  [INFERRED]
  src\context\AdminAuthContext.jsx → src\pages\Admin\TechnicalDashboard.jsx

## Communities

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (16): getDefaultAdminRoute(), useAdminAuth(), AdminHomeRedirect(), AttendanceAdmin(), BudgetTracker(), Header(), HrdDashboard(), AdminLogin() (+8 more)

### Community 5 - "Community 5"
Cohesion: 0.4
Nodes (1): CreateEvent()

### Community 6 - "Community 6"
Cohesion: 0.4
Nodes (1): EditEvent()

### Community 8 - "Community 8"
Cohesion: 0.67
Nodes (2): EventRegistration(), formatEventDescription()

### Community 9 - "Community 9"
Cohesion: 0.5
Nodes (2): ThemeToggle(), useTheme()

### Community 10 - "Community 10"
Cohesion: 0.5
Nodes (1): MemberPortal()

### Community 11 - "Community 11"
Cohesion: 0.5
Nodes (1): AdminDashboard()

### Community 13 - "Community 13"
Cohesion: 1.0
Nodes (2): AdminShell(), formatPosition()

### Community 41 - "Community 41"
Cohesion: 1.0
Nodes (1): CalendarPage()

### Community 42 - "Community 42"
Cohesion: 1.0
Nodes (1): TechnicalDashboard()

## Knowledge Gaps
- **Thin community `Community 5`** (5 nodes): `CreateEvent()`, `emptyField()`, `Field()`, `Section()`, `CreateEvent.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 6`** (5 nodes): `EditEvent()`, `emptyField()`, `Field()`, `Section()`, `EditEvent.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 8`** (4 nodes): `EventRegistration()`, `formatEventDescription()`, `Input()`, `EventRegistration.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 9`** (4 nodes): `themeButton.jsx`, `useTheme.jsx`, `ThemeToggle()`, `useTheme()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 10`** (4 nodes): `AttendanceSection()`, `formatDate()`, `MemberPortal()`, `MemberPortal.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 11`** (4 nodes): `AdminDashboard()`, `EventThumbnail()`, `getRegistrationCount()`, `Dashboard.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 13`** (3 nodes): `AdminShell()`, `formatPosition()`, `AdminShell.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 41`** (2 nodes): `CalendarPage()`, `CalendarPage.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 42`** (2 nodes): `TechnicalDashboard.jsx`, `TechnicalDashboard()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useAdminAuth()` connect `Community 0` to `Community 5`, `Community 6`, `Community 8`, `Community 41`, `Community 10`, `Community 11`, `Community 42`, `Community 13`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Why does `CreateEvent()` connect `Community 5` to `Community 0`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Why does `EditEvent()` connect `Community 6` to `Community 0`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Are the 21 inferred relationships involving `useAdminAuth()` (e.g. with `AdminHomeRedirect()` and `AdminShell()`) actually correct?**
  _`useAdminAuth()` has 21 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `getDefaultAdminRoute()` (e.g. with `AdminHomeRedirect()` and `Header()`) actually correct?**
  _`getDefaultAdminRoute()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `AdminLogin()` (e.g. with `useAdminAuth()` and `getDefaultAdminRoute()`) actually correct?**
  _`AdminLogin()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `AdminHomeRedirect()` (e.g. with `useAdminAuth()` and `getDefaultAdminRoute()`) actually correct?**
  _`AdminHomeRedirect()` has 2 INFERRED edges - model-reasoned connections that need verification._