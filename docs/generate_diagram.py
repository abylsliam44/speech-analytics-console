"""Generates docs/architecture.svg for the Speech Analytics Console."""
import sys

W, H = 1440, 1040
out = []
add = out.append
FONT = "Inter, Segoe UI, Helvetica, Arial, sans-serif"
MONO = "JetBrains Mono, Menlo, Consolas, monospace"

C = dict(text="#0f1b2d", text2="#4a5a70", text3="#8392a7", border="#cfd7e3",
         app="#e8f0fb", appS="#2b6cb0", feat="#e3f3f2", featS="#0b7a75",
         shared="#f1edfb", sharedS="#6b46c1", page="#f4f6fa", data="#fdf4e3", dataS="#b7791f",
         event="#f47230", tag="#0b7a75", dep="#8392a7")


def rect(x, y, w, h, fill, stroke, r=10, dash=None, sw=1.5):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')


def text(x, y, s, size=13, weight=400, color=C["text"], anchor="start", font=FONT):
    s = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    add(f'<text x="{x}" y="{y}" font-family="{font}" font-size="{size}" font-weight="{weight}" fill="{color}" text-anchor="{anchor}">{s}</text>')


def arrow(x1, y1, x2, y2, color, dash=None, width=1.6, marker="dep"):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="{width}"{d} marker-end="url(#m-{marker})"/>')


def path(d, color, dash=None, width=1.6, marker="dep"):
    dd = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}"{dd} marker-end="url(#m-{marker})"/>')


def band(y, h, label, sub, fill, stroke):
    rect(20, y, W - 40, h, fill, stroke, r=14, sw=1.2)
    text(40, y + 26, label, 15, 700, stroke)
    text(40 + 9.5 * len(label) + 14, y + 26, sub, 12, 400, C["text2"])


add(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">')
add('<defs>')
for name, col in [("dep", C["dep"]), ("event", C["event"]), ("tag", C["tag"])]:
    add(f'<marker id="m-{name}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{col}"/></marker>')
add('</defs>')
rect(0, 0, W, H, "#ffffff", "#ffffff", r=0)
text(20, 36, "Speech Analytics Console — frontend architecture", 22, 700)
text(20, 58, "React 18 + TypeScript · feature-based layers · Container/Presenter · Redux Toolkit + RTK Query · Mock Service Worker", 13, 400, C["text2"])

# ---------- pages ----------
y0 = 80
band(y0, 96, "pages/", "Route-level composition, lazy-loaded (one bundle chunk per page). No business logic.", C["page"], C["text2"])
pages = ["LoginPage", "DashboardPage", "CallsPage", "CallDetailPage", "NotificationsPage", "SettingsPage", "ProfilePage"]
px = 40
for p in pages:
    w = 7.2 * len(p) + 22
    rect(px, y0 + 44, w, 34, "#ffffff", C["border"], r=7)
    text(px + w / 2, y0 + 66, p, 12, 600, C["text"], "middle", MONO)
    px += w + 10

# ---------- app ----------
y1 = 204
band(y1, 104, "app/", "Composition root — the only layer that knows every feature.", C["app"], C["appS"])
apps = [("router/routes.tsx", "routes, RequireAuth guard, lazy pages"),
        ("layout/AppShell", "sidebar, header widgets, <Outlet/>"),
        ("store/store.ts", "combineReducers · listeners · token DI"),
        ("providers/AppProviders", "Redux Provider (injectable store)")]
ax = 40
for name, desc in apps:
    rect(ax, y1 + 40, 332, 50, "#ffffff", C["appS"], r=8, sw=1.2)
    text(ax + 14, y1 + 61, name, 13, 700, C["appS"], font=MONO)
    text(ax + 14, y1 + 79, desc, 11.5, 400, C["text2"])
    ax += 344

# ---------- features ----------
y2 = 336
band(y2, 352, "features/", "Vertical slices. Each exposes a public API (index.ts); internals are private (ESLint-enforced).", C["feat"], C["featS"])
feats = [
    ("auth", ["LoginContainer → LoginForm", "ProfileContainer, UserMenu", "RequireAuth"], ["useAuth (facade)"], ["authSlice", "listeners: persist, reset cache"], ["login, getMe, updateProfile"]),
    ("calls", ["CallsListContainer → CallsTable", "CallDetailContainer →", "  TranscriptView, FlagReviewPanel"], ["useCallFilters (URL)", "useFlagReview"], ["reviewSlice (UI state)", "lib/transcript (pure)"], ["getCalls, getCall,", "reviewFlag (optimistic)"]),
    ("dashboard", ["DashboardContainer →", "  KpiGrid, charts (Recharts)"], ["—"], ["lib/kpi (view models)"], ["getDashboardStats"]),
    ("notifications", ["NotificationBell (widget)", "NotificationsContainer", "ToastViewport"], ["useNotifications (polling)"], ["toastsSlice", "(reacts to domain events)"], ["getNotifications, markRead", "(optimistic)"]),
    ("settings", ["SettingsContainer →", "  SettingsView"], ["—"], ["settingsSlice", "listeners: persist"], ["— (local only)"]),
]
fx, fw, gap = 40, 264, 12
centers = {}
for name, ui, hooks, model, api in feats:
    top = y2 + 58
    rect(fx, top, fw, 244, "#ffffff", C["featS"], r=10, sw=1.4)
    rect(fx, top, fw, 32, C["featS"], C["featS"], r=10)
    rect(fx, top + 18, fw, 14, C["featS"], C["featS"], r=0)
    text(fx + 14, top + 22, name, 14, 700, "#ffffff", font=MONO)
    text(fx + fw - 12, top + 22, "index.ts", 11, 500, "#c6ece9", "end", MONO)
    yy = top + 50
    for label, lines in [("ui", ui), ("hooks", hooks), ("model", model), ("api", api)]:
        text(fx + 14, yy, label, 11, 700, C["featS"], font=MONO)
        for i, ln in enumerate(lines):
            text(fx + 70, yy + i * 15, ln, 11.5, 400, C["text"])
        yy += max(1, len(lines)) * 15 + 12
    centers[name] = fx + fw / 2
    fx += fw + gap

# cross-feature dependency through public API
yarc = y2 + 46
for src in ["calls", "notifications"]:
    path(f"M{centers[src] + (40 if src == 'calls' else -10)},{y2 + 58} C{centers[src]},{yarc - 4} {centers['settings']},{yarc - 4} {centers['settings'] - 30},{y2 + 56}", C["dep"], dash="4 3", width=1.3)
text(centers["dashboard"] + 70, yarc - 6, "uses settings selectors via its public API", 11, 500, C["text2"], "middle")

# ---------- shared ----------
y3 = 716
band(y3, 124, "shared/", "Lowest layer, feature-agnostic.", C["shared"], C["sharedS"])
shared = [("api/", "baseApi (RTK Query), contracts.ts,", "authToken.ts (DI), errors"),
          ("model/events.ts", "domain events: flagReviewed,", "sessionExpired, toastRequested"),
          ("ui/", "Button, Card, Badge, QueryState,", "Pagination, Toggle, Skeleton…"),
          ("hooks/", "useDebouncedValue, useHotkeys,", "useSearchParamsState, …"),
          ("lib/ · config/", "format, storage service,", "env, mock API config")]
sx = 40
for name, l1, l2 in shared:
    rect(sx, y3 + 58, 264, 56, "#ffffff", C["sharedS"], r=8, sw=1.2)
    text(sx + 12, y3 + 76, name, 12.5, 700, C["sharedS"], font=MONO)
    text(sx + 12, y3 + 92, l1, 11.5, 400, C["text2"])
    text(sx + 12, y3 + 106, l2, 11.5, 400, C["text2"])
    sx += 276

# ---------- data ----------
y4 = 866
band(y4, 96, "Data access", "One RTK Query cache, invalidated by tags: Call · CallList · Stats · Notifications · Me", C["data"], C["dataS"])
rect(40, y4 + 38, 330, 48, "#ffffff", C["dataS"], r=8)
text(205, y4 + 58, "REST  /api/*", 13, 700, C["dataS"], "middle", MONO)
text(205, y4 + 76, "fetchBaseQuery + 401 → sessionExpired", 11, 400, C["text2"], "middle")
rect(430, y4 + 38, 420, 48, "#ffffff", C["dataS"], r=8)
text(640, y4 + 58, "Mock Service Worker (src/mocks)", 12.5, 700, C["dataS"], "middle")
text(640, y4 + 76, "handlers + in-memory db · synthetic kk-ru calls", 11, 400, C["text2"], "middle")
rect(910, y4 + 38, 300, 48, "#ffffff", C["dataS"], r=8, dash="5 4")
text(1060, y4 + 58, "Real backend", 12.5, 700, C["dataS"], "middle")
text(1060, y4 + 76, "VITE_USE_MOCK_API=false", 11, 400, C["text2"], "middle", MONO)
arrow(370, y4 + 62, 428, y4 + 62, C["dep"])
path(f"M330,{y4 + 86} C330,{y4 + 94} 1060,{y4 + 94} 1060,{y4 + 88}", C["dep"], dash="4 3", width=1.2)

# ---------- dependency arrows between layers ----------
for x in (200, 720, 1240):
    arrow(x, y0 + 96, x, y1 - 2, C["dep"])
for x in (200, 720, 1240):
    arrow(x, y1 + 104, x, y2 - 2, C["dep"])
for x in (172, 1300):
    arrow(x, y2 + 352, x, y3 - 2, C["dep"])
arrow(172, y3 + 124, 172, y4 - 2, C["dep"])

# ---------- domain event flow ----------
ev_x = 40 + 276 + 132  # centre of events box
path(f"M{centers['calls'] - 60},{y2 + 302} L{centers['calls'] - 60},{y3 + 40} L{ev_x - 20},{y3 + 40} L{ev_x - 20},{y3 + 56}", C["event"], width=2, marker="event")
path(f"M{ev_x + 20},{y3 + 56} L{ev_x + 20},{y3 + 46} L{centers['notifications'] + 60},{y3 + 46} L{centers['notifications'] + 60},{y2 + 304}", C["event"], width=2, marker="event")
text(ev_x + 240, y3 + 38, "flagReviewed event → toast in notifications, progress in calls", 11.5, 600, C["event"])

# cache invalidation arrows (calls.reviewFlag → Stats / Notifications)
path(f"M{centers['calls'] + 70},{y2 + 302} C{centers['calls'] + 90},{y2 + 326} {centers['dashboard'] + 30},{y2 + 326} {centers['dashboard'] + 40},{y2 + 304}", C["tag"], dash="6 3", width=1.8, marker="tag")
text(centers["calls"] + 96, y2 + 343, "invalidatesTags: Stats, CallList, Notifications", 11.5, 600, C["tag"], "start")

# ---------- legend ----------
ly = H - 40
items = [(C["dep"], None, "depends on (imports)", "dep"), (C["dep"], "4 3", "via public API only", "dep"),
         (C["event"], None, "domain event (Redux action)", "event"), (C["tag"], "6 3", "RTK Query tag invalidation", "tag")]
lx = 40
for col, dash, label, m in items:
    arrow(lx, ly, lx + 40, ly, col, dash=dash, width=1.8, marker=m)
    text(lx + 50, ly + 4, label, 12, 500, C["text2"])
    lx += 70 + 7 * len(label) + 30

add('</svg>')
open(sys.argv[1], "w").write("\n".join(out))
