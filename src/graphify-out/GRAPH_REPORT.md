# Graph Report - src  (2026-12-27)

## Corpus Check
- 76 files · ~63,714 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 168 nodes · 121 edges · 8 communities detected
- Extraction: 79% EXTRACTED · 21% INFERRED · 0% AMBIGUOUS · INFERRED: 26 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 13|Community 13]]

## God Nodes (most connected - your core abstractions)
1. `useAdminAuth()` - 21 edges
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
- `CreateEvent()` --calls--> `useAdminAuth()`  [INFERRED]
  src\pages\Admin\CreateEvent.jsx → src\context\AdminAuthContext.jsx
- `AdminDashboard()` --calls--> `useAdminAuth()`  [INFERRED]
  src\pages\Admin\Dashboard.jsx → src\context\AdminAuthContext.jsx
- `EditEvent()` --calls--> `useAdminAuth()`  [INFERRED]
  src\pages\Admin\EditEvent.jsx → src\context\AdminAuthContext.jsx
- `AdminHomeRedirect()` --calls--> `useAdminAuth()`  [INFERRED]
  src\App.jsx → src\context\AdminAuthContext.jsx
- `AdminShell()` --calls--> `useAdminAuth()`  [INFERRED]
  src\Components\Admin\AdminShell.jsx → src\context\AdminAuthContext.jsx

## Communities

### Community 0 - "Community 0"
Cohesion: 0.1
Nodes (11): useAdminAuth(), AttendanceAdmin(), BudgetTracker(), CalendarPage(), HrdDashboard(), PoaReports(), ProtectedRoute(), RoleManager() (+3 more)

### Community 1 - "Community 1"
Cohesion: 0.12
Nodes (7): getDefaultAdminRoute(), AdminHomeRedirect(), Header(), AdminLogin(), getSafeReturnTo(), MemberPortal(), MobileMenu()

### Community 6 - "Community 6"
Cohesion: 0.4
Nodes (1): CreateEvent()

### Community 7 - "Community 7"
Cohesion: 0.4
Nodes (1): EditEvent()

### Community 9 - "Community 9"
Cohesion: 0.5
Nodes (2): ThemeToggle(), useTheme()

### Community 10 - "Community 10"
Cohesion: 0.67
Nodes (2): EventRegistration(), formatEventDescription()

### Community 11 - "Community 11"
Cohesion: 0.5
Nodes (1): AdminDashboard()

### Community 13 - "Community 13"
Cohesion: 1.0
Nodes (2): AdminShell(), formatPosition()

## Knowledge Gaps
- **Thin community `Community 6`** (5 nodes): `CreateEvent()`, `emptyField()`, `Field()`, `Section()`, `CreateEvent.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 7`** (5 nodes): `EditEvent()`, `emptyField()`, `Field()`, `Section()`, `EditEvent.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 9`** (4 nodes): `themeButton.jsx`, `useTheme.jsx`, `ThemeToggle()`, `useTheme()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 10`** (4 nodes): `EventRegistration()`, `formatEventDescription()`, `Input()`, `EventRegistration.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 11`** (4 nodes): `AdminDashboard()`, `EventThumbnail()`, `getRegistrationCount()`, `Dashboard.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 13`** (3 nodes): `AdminShell()`, `formatPosition()`, `AdminShell.jsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useAdminAuth()` connect `Community 0` to `Community 1`, `Community 6`, `Community 7`, `Community 10`, `Community 11`, `Community 13`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Why does `CreateEvent()` connect `Community 6` to `Community 0`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Why does `EditEvent()` connect `Community 7` to `Community 0`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Are the 20 inferred relationships involving `useAdminAuth()` (e.g. with `AdminHomeRedirect()` and `AdminShell()`) actually correct?**
  _`useAdminAuth()` has 20 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `getDefaultAdminRoute()` (e.g. with `AdminHomeRedirect()` and `Header()`) actually correct?**
  _`getDefaultAdminRoute()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `AdminLogin()` (e.g. with `useAdminAuth()` and `getDefaultAdminRoute()`) actually correct?**
  _`AdminLogin()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `AdminHomeRedirect()` (e.g. with `useAdminAuth()` and `getDefaultAdminRoute()`) actually correct?**
  _`AdminHomeRedirect()` has 2 INFERRED edges - model-reasoned connections that need verification._