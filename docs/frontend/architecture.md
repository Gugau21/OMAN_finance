# OMAN Finance frontend architecture

## Scope

This architecture describes iteration 1:

- View the market status.
- View all tracked stocks.
- Sort stocks by symbol, price, or change (planned).
- Open a stock details page.
- View 60 one-minute candles and volumes.
- Switch between line and candle charts.
- Receive live updates over STOMP.

Iteration 1 has no login, account, portfolio, order, or trading feature. The
architecture includes stable boundaries so those features can be added later
without rewriting market and stock code.

## Architecture overview

```mermaid
flowchart TD
    Browser["Browser"]
    Router["React Router"]
    Shell["App Shell"]
    Pages["Feature Pages"]
    UI["Feature UI"]
    Primitives["Reusable UI / Charts"]
    Hooks["Feature Hooks"]
    Query["TanStack Query"]
    API["REST Adapter"]
    Realtime["STOMP Service"]
    Validation["Mappers / Validators"]
    Models["Frontend Models"]
    Backend["Spring Boot Backend"]

    Browser --> Router
    Router --> Shell
    Shell --> Pages
    Pages --> Hooks
    Pages --> UI
    UI --> Primitives
    Hooks --> Query
    Hooks --> API
    Hooks --> Realtime
    Query --> Models
    API -->|"GET /api/*"| Backend
    Realtime -->|"SUBSCRIBE /topic/*"| Backend
    Backend -->|"REST JSON"| Validation
    Backend -->|"STOMP payload"| Validation
    Validation --> Query
    Validation --> Models
    Models --> UI
```

## Communication rules

| Block            | May communicate with                  | Must not communicate with    |
| ---------------- | ------------------------------------- | ---------------------------- |
| Route page       | Feature hook, feature UI, route state | HTTP, STOMP, backend DTOs    |
| Feature hook     | Query, REST adapter, realtime service | HTML or chart implementation |
| Query cache      | Feature hooks                         | Backend endpoints directly   |
| REST adapter     | Backend `/api/*`, validators          | UI components and pages      |
| STOMP service    | Backend `/ws`, topic registry         | Individual pages             |
| Mapper/validator | API payloads and frontend models      | React components             |
| Feature UI       | Props and callbacks                   | Fetching and WebSocket logic |
| UI primitives    | Props only                            | Feature state and backend    |

The dependency direction is:

```text
pages -> hooks -> infrastructure
pages -> feature components -> reusable UI
```

Infrastructure must never import pages or feature components.

### Page and component contract

- A page calls each feature data hook once and passes data, state, and callbacks
  down as props. Feature components never call data hooks, API modules, or
  STOMP: each data-hook call opens its own topic subscriptions and buffers.
- A feature component that renders its own loading/error/empty states takes them
  under the hook's names: `isPending: boolean`, `error: Error | null`, the data
  as `T | null | undefined` (not defaulted to `[]` by the page), and
  `onRetry: () => void`. Examples: `StockTable`, `MarketStatusIndicator`.
- Components take only the fields they render (`StockPriceChart` takes
  `points`, `candles`, `trend`, and `label`, not the whole `StockDetail`).
- Feature components may use UI-only hooks (`useState`, `useMemo`).
- Charts accept only the public input models from
  `components/charts/model/chartTypes.ts` (`ChartPricePoint`, `ChartCandle`).
- Recharts row types (`PriceChartDatum`, `CandleChartDatum`) and their
  converters (`toPriceChartData`, `toCandleChartData`) live in
  `components/charts/model/rechartsData.ts`. They are internal to
  `components/charts/`: charts, tooltips, and bar shapes share them instead of
  redeclaring the shape. `features/` and `pages/` must not import them.

## Module descriptions

### Application shell

**Files**

```text
src/app/
  App.tsx
  AppShell.tsx
  env.ts
  providers/
  router/
```

**Responsibilities**

- Configure React Router and shared providers.
- Render layouts and navigation.
- Define global loading and error integration.

The shell must not contain market fetching or stock data assembly.

**Future extension**

Later features can add route guards and application providers here without
changing feature components.

### Router

**Iteration routes**

```text
/                         Stock market overview
/stocks/:symbol            Stock details
```

The symbol is a route parameter, not local state in `App`. React Router should
own navigation and browser history.

**Future extension**

Additional features use independent route groups, for example
`/portfolio`, `/trade`, or `/orders`.

### UI primitives

**Files**

```text
src/components/ui/
  Button.tsx
  SegmentedControl.tsx
  Skeleton.tsx
  TrendText.tsx
  trend.ts            Trend type and getTrend(change)

src/components/layouts/
  AppHeader.tsx
  AppLayout.tsx
```

**Responsibilities**

- Reusable accessible controls and layout.
- Design tokens and Tailwind variants.
- Loading, error, empty, and disabled presentations.

UI primitives receive props and callbacks only. They do not know about stocks,
REST, or STOMP.

### Charts

**Files**

```text
src/components/charts/
  PriceLineChart.tsx
  Sparkline.tsx
  CandleChart.tsx
  CandleTooltip.tsx
  CandlestickShape.tsx
  chartTheme.ts
  model/chartTypes.ts     public inputs: ChartPricePoint, ChartCandle
  model/rechartsData.ts   internal: PriceChartDatum, CandleChartDatum, toPriceChartData, toCandleChartData
```

**Responsibilities**

- Reusable chart rendering.
- Hover tooltips and accessible labels.

Feature hooks provide chart-ready data. Charts must not fetch or subscribe.
Time and price formatting comes from `src/lib/format/`.

### Formatting

**Files**

```text
src/lib/format/
  number.ts   formatPrice, formatSignedNumber, formatSignedPercent, formatVolume
  date.ts     formatMarketDate (New York trading day), formatTime
```

Pure `Intl` formatters shared by charts and feature components. Formatting holds
no UI types; `Trend` lives in `components/ui/trend.ts`.

### Feedback

**Files**

```text
src/components/feedback/
  EmptyState.tsx
  ErrorState.tsx      optional onRetry renders the Retry button
```

Loading skeletons are feature-specific (`StockTableSkeleton`,
`StockDetailSkeleton`) and built from `components/ui/Skeleton.tsx`.

Every REST or realtime feature should present consistent loading, error,
empty, stale, and retry states.

### Market feature

**Files**

```text
src/features/market/
  api/marketApi.ts
  api/marketStatusDto.ts
  model/market.ts
  hooks/useMarketStatus.ts
  mappers/marketMapper.ts
  realtime/marketMessageParser.ts
  mocks/marketStatusMock.ts
  components/MarketStatusIndicator.tsx
  tests/
```

The app pages that use this feature are in `src/pages/`.

**Responsibilities**

- `GET /api/market/status`.
- Subscribe to `/topic/market/status`.
- Validate and cache market status.
- Display open/closed status and relevant dates.

The market feature model uses `Date` for timestamps. REST and STOMP payloads
remain RFC 3339 strings at the transport boundary. `marketStatusDto.ts`
validates REST payloads and `marketMessageParser.ts` validates STOMP payloads;
`marketMapper` converts validated timestamps to `Date` before the data enters
the Query Cache. This keeps timestamp comparisons and date formatting
consistent.

**Future extension**

Trading windows or account features can consume the shared market-status model
without duplicating status fetching.

### Stocks feature

**Files**

```text
src/features/stocks/
  api/stocksApi.ts
  api/StockApiDto.ts
  model/stock.ts
  hooks/useStockList.ts
  mappers/stockListMapper.ts
  realtime/stockMessageParser.ts
  mocks/stockMocks.ts
  components/StockTable.tsx
  components/StockTableRow.tsx
  components/StockTableSkeleton.tsx
  components/stockTableColumns.ts
  tests/
```

The app pages that use this feature are in `src/pages/`.

**Responsibilities**

- Load stock identities.
- Load statistics and sparklines.
- Sort stocks by symbol, price, or change.
- Merge live stat and sparkline updates.

REST endpoints:

```text
GET /api/stocks
GET /api/stocks/stat
GET /api/stocks/sparkline
```

STOMP topics:

```text
/topic/stocks/stat
/topic/stocks/sparkline
```

This feature owns stock data assembly. `src/data/dataSource.ts` provides the
real/mock data-source switch; API requests, models, and mapping are owned by
the feature.

**Future extension**

Portfolio, watchlists, trading, and order features can reuse the stock identity,
stat, candle, and realtime models under separate feature folders.

### Stock detail feature

**Files**

```text
src/features/stock_detail/
  api/StockDetailApi.ts
  api/StockDetailApiDto.ts
  model/stock_detail.ts
  realtime/stockDetailMessageParser.ts
  mappers/stockDetailMapper.ts
  hooks/useStockDetail.ts
  mocks/stockDetailMocks.ts
  components/StockDetailHeader.tsx
  components/StockDetailSkeleton.tsx
  components/StockPriceChart.tsx
  tests/
```

`model/stock_detail.ts` defines `StockDetail` (`symbol`, `stat`, `sparkline`,
`candles: ChartCandle[]`). It reuses `StockStat` and `Sparkline` from
`features/stocks/model/stock.ts`, which owns the shared stock models.

**Responsibilities**

- Load a symbol's stat and candle snapshots.
- Merge symbol-specific realtime stat and candle messages.
- Build the candle chart data and its sparkline from the same candles.

REST endpoints:

```text
GET /api/stocks/{symbol}/stat
GET /api/stocks/{symbol}/candles
```

STOMP topics:

```text
/topic/stocks/{symbol}/stat
/topic/stocks/{symbol}/candles
```

This feature owns the stock-detail model and mapping. It uses the shared
realtime infrastructure for subscriptions and query-cache updates.

### REST infrastructure

**Files**

```text
src/lib/http/
  client.ts
  errors.ts
```

**Responsibilities**

- Shared fetch configuration.
- Abort and cancellation handling.
- HTTP error conversion.
- JSON parsing and response validation hooks.

Each feature owns its endpoint definitions and Query keys.
The shared query result type is in `src/lib/query/types.ts`.

### Realtime infrastructure

**Files**

```text
src/lib/realtime/
  stompClient.ts
  subscriptions.ts
  useRealtimeTopic.ts
  useMessageBuffer.ts
  useRealtimeError.ts
  useInvalidateOnReconnect.ts
```

**Responsibilities**

- One shared STOMP connection.
- Typed topic subscriptions.
- Automatic reconnect and resubscription.
- Reusable topic subscription, message buffering, error/retry, and reconnect
  invalidation hooks.
- Delivery of validated topic messages to feature-owned merge functions.

No page or chart should create a STOMP client.

**Future extension**

Future authentication may require connection credentials. Keep credentials and
authorization in the realtime infrastructure while preserving the same
subscription and cache-update API.

## State model

| State                 | Technology                | Owner                                   |
| --------------------- | ------------------------- | --------------------------------------- |
| REST snapshots        | TanStack Query            | Feature hooks                           |
| Live market updates   | STOMP + TanStack Query    | Feature hooks + realtime infrastructure |
| Route state           | React Router              | Router                                  |
| Component-local state | React `useState`          | Component                               |
| Form state            | React Hook Form           | Future feature                          |
| Shared UI state       | Zustand only if necessary | App shell                               |

Redux is not needed initially. TanStack Query is the source of truth for server
state.

## API DTOs and UI models

```text
docs/api_contract.yaml
  -> npm run generate:api-types
  -> src/types/api.generated.ts
  -> feature/chart mapper validates DTO and maps to UI model
  -> TanStack Query cache
  -> hooks and UI
```

`src/types/api.generated.ts` contains generated REST DTO types and must not be
edited manually. The REST contract is the source of truth. Run
`npm run generate:api-types` from `frontend/` after changing the contract.
Generated DTOs describe the wire format, including RFC 3339 timestamp strings.

Feature and chart models describe frontend needs instead. For example,
`MarketStatus.timestamp` and stock/chart timestamps are `Date` instances after
mapping. `StockListItem` is the stock-list UI model, assembled from generated
`Stock`, `StockStat`, and `Sparkline` DTOs. DTO validation and conversion to UI
models happen before data is stored in the Query Cache.

Chart components share only chart input models from
`components/charts/model/chartTypes.ts`. Feature API and realtime modules
validate wire data; feature mappers convert validated data into UI and chart
models (for example, `features/stock_detail/mappers/stockDetailMapper.ts` for
candles and `features/stocks/mappers/stockListMapper.ts` for stock-list data).
Different features and endpoints may have different wire formats.

```text
REST JSON
  -> marketApi: validate as generated MarketStatusDto
  -> marketMapper: MarketStatusDto -> MarketStatus UI model
  -> Query Cache
  -> useMarketStatus
  -> page/UI
```

Generated types prevent manually maintained copies of the OpenAPI schemas. UI
model types remain hand-authored because they represent frontend needs rather
than the backend wire format. STOMP market-status messages use the same
runtime DTO validator and mapper as REST responses.

## Initial REST flow

```mermaid
sequenceDiagram
    participant Page as Stock Details Page
    participant Hook as useStockDetail
    participant Query as TanStack Query
    participant API as StockDetailApi
    participant Mapper as stockDetailMapper
    participant Backend as Backend REST

    Page->>Hook: symbol = "AAPL"
    Hook->>Query: useQuery(stockDetailQueryKey(symbol))
    alt On mount or reconnect
        Query->>Hook: Run queryFn
        Hook->>API: Fetch stat and candles
        API->>Backend: GET /api/stocks/AAPL/candles
        API->>Backend: GET /api/stocks/AAPL/stat
        Backend-->>API: REST DTOs
        API-->>Hook: Validated stat and candle responses
        Hook->>Mapper: toStockDetail(stat, candles)
        Mapper-->>Hook: StockDetail
        Hook->>Mapper: Replay buffered messages (merge*)
        Mapper-->>Hook: StockDetail with latest messages
        Hook-->>Query: StockDetail
        Query->>Query: Store result in cache
    end
    Query-->>Hook: StockDetail
    Hook-->>Page: Domain/view model
    Page-->>Page: Render chart and stock UI
```

The stock-detail hook fetches and maps the snapshot in its query function.
TanStack Query stores the result and notifies hooks subscribed to the same query
key. The mapper stays pure and does not access TanStack Query.

## Live update flow

```mermaid
sequenceDiagram
    participant Backend as Backend /ws
    participant RT as STOMP Service
    participant Hook as useStockDetail / useRealtimeTopic
    participant Parser as stockDetailMessageParser
    participant Query as TanStack Query
    participant Mapper as stockDetailMapper
    participant Page as Stock Details Page

    Backend-->>RT: Candle payload
    RT-->>Hook: Deliver subscribed topic message
    Hook->>Parser: parseStockCandleMessage(payload)
    Parser-->>Hook: StockCandleMessage
    Hook->>Query: setQueryData(queryKey, merge updater)
    Query->>Mapper: mergeStockCandleMessage(current, message)
    Mapper-->>Query: Updated StockDetail
    Query-->>Hook: Notify subscribed observer
    Hook-->>Page: Updated candles
    Page-->>Page: Render updated chart
```

The feature hook receives messages from the STOMP subscription and updates the
query cache through `useRealtimeTopic`. The feature parser validates each
payload, and the pure feature mapper decides how it changes cached data. See
**Merge rules** for timestamp, symbol, and reference-preservation behavior.

## Feature hook conventions

### Merge rules

- Equal timestamps: the realtime message wins.
- Older messages leave the current data unchanged.
- If an update changes nothing, return the same `current` reference.
- Ignore updates whose symbol does not match the detail or an existing list
  item; realtime messages never add stock-list items.
- Newer candle and sparkline points append, retaining at most 60 points.
- Ordering checks live only in pure `merge*` functions in `features/<f>/mappers/`.
- Compare timestamps as epoch milliseconds.
- If any REST part is `null`, the hook returns `null`; buffered messages never create data.

### Hook contract

- Every feature hook returns `RealtimeQueryResult<T>`:

  ```ts
  type RealtimeQueryResult<T> = {
    data: T | null | undefined;
    isPending: boolean;
    isFetching: boolean;
    error: Error | null;
    retry: () => Promise<unknown>;
  };
  ```

- `useStockDetail` reports `isPending: false` when no symbol is provided, even
  though its query is disabled.
- `useRealtimeTopic` owns STOMP subscription, parsing, timestamp-ordered buffering,
  query-cache merging, and routing realtime errors/messages.
- `useMessageBuffer` stores latest messages by key, replays them over REST snapshots,
  and can be cleared when a detail symbol changes.
- `useRealtimeError` combines query and realtime errors; `retry()` clears realtime
  errors and refetches.
- `useInvalidateOnReconnect` invalidates the query when the STOMP connection
  reconnects while the hook is enabled.
- Realtime callbacks and query keys live in refs, so topic subscriptions stay stable
  without requiring callers to wrap callbacks in `useCallback`.
- Realtime-backed queries use `staleTime: Infinity` and `refetchOnMount: 'always'`
  because subscriptions stop when hooks unmount; remounts fetch a fresh snapshot
  while cached data remains available.
- Helper tests live next to their files in `lib/`; feature hook tests live in
  `features/<feature>/tests/`.

### File layout per feature

```text
features/<feature>/
  api/
  model/
  realtime/<feature>MessageParser.ts
  mappers/<feature>Mapper.ts
  hooks/use<Feature>.ts
  mocks/
  components/   props-only feature UI (see "Page and component contract")
  tests/
```

## Complete candle data flow

```mermaid
sequenceDiagram
    participant Page as StockDetailsPage
    participant Hook as useStockDetail
    participant Query as TanStack Query
    participant API as StockDetailApi
    participant Parser as stockDetailMessageParser
    participant Mapper as stockDetailMapper
    participant Backend as Backend REST / STOMP
    participant RT as STOMP Service
    participant Chart as CandleChart

    Page->>Hook: symbol = "AAPL"
    Hook->>Query: observe stockDetailQueryKey(symbol)

    alt On mount or reconnect
        Query->>Hook: Run queryFn
        Hook->>API: Fetch stat and candles
        API->>Backend: GET /api/stocks/AAPL/candles
        API->>Backend: GET /api/stocks/AAPL/stat
        Backend-->>API: REST DTOs
        API-->>Hook: Validated stat and candle responses
        Hook->>Mapper: toStockDetail(stat, candles)
        Mapper-->>Hook: StockDetail
        Hook->>Mapper: Replay buffered messages (merge*)
        Mapper-->>Hook: StockDetail with latest messages
        Hook-->>Query: StockDetail
        Query->>Query: store snapshot
    end

    Query-->>Hook: candles and loading/error state
    Hook-->>Page: StockDetail
    Page->>Chart: render candles

    Hook->>RT: Subscribe to /topic/stocks/AAPL/candles
    Backend-->>RT: live candle payload
    RT-->>Hook: Deliver subscribed topic message
    Hook->>Parser: parseStockCandleMessage(payload)
    Parser-->>Hook: StockCandleMessage
    Hook->>Query: setQueryData(queryKey, merge updater)
    Query->>Mapper: mergeStockCandleMessage(current, message)
    Mapper-->>Query: Updated StockDetail
    Query-->>Hook: notify subscribed observer
    Hook-->>Page: updated candles
    Page->>Chart: rerender updated candles
```

## Reconnect flow

```mermaid
sequenceDiagram
    participant RT as Realtime Service
    participant WS as STOMP /ws
    participant Hook as Feature Hook
    participant Query as TanStack Query
    participant API as REST Adapter
    participant Mapper as Feature Mapper

    WS-->>RT: Disconnect
    RT->>RT: Retry
    RT->>WS: Reconnect
    RT->>WS: Resubscribe active topics
    RT-->>Hook: Notify reconnected
    Hook->>Query: invalidateQueries(queryKey)
    Query->>Hook: Run queryFn
    Hook->>API: Refetch REST snapshot
    API-->>Hook: Validated DTOs
    Hook->>Mapper: Map snapshot
    Mapper-->>Hook: Domain snapshot
    Hook->>Mapper: Replay buffered messages (merge*)
    Mapper-->>Hook: Snapshot with latest messages
    Hook-->>Query: Fresh snapshot and buffered messages
    Query-->>Hook: Notify observer
```

A reconnect must not leave stale or duplicated market data. REST snapshot
refetch is required before or alongside the resubscription merge.

## Stocks list merge

```mermaid
sequenceDiagram
    participant Hook as useStockList
    participant Query as TanStack Query
    participant API as stocksApi
    participant Mapper as stockListMapper
    participant Cache as Query Cache
    participant RT as STOMP Service
    participant Parser as stockMessageParser

    Query->>Hook: Run queryFn
    Hook->>API: Fetch stocks, stats, and sparklines
    API-->>Hook: Validated DTOs
    Hook->>Mapper: toStockList(stocks, stats, sparklines)
    Mapper-->>Hook: StockListItem[]
    Hook->>Mapper: Replay buffered messages (merge*)
    Mapper-->>Hook: StockListItem[] with latest messages
    Hook-->>Query: StockListItem[]
    Query->>Cache: Store stocks:list
    Cache-->>Hook: Notify observer

    RT-->>Hook: Deliver stat or sparkline payload
    Hook->>Parser: Parse live payload
    Parser-->>Hook: Validated stock message
    Hook->>Query: setQueryData(queryKey, merge updater)
    Query->>Mapper: merge stock stat or sparkline point
    Mapper-->>Query: Updated stock list
    Cache-->>Hook: Notify observer
```

Sorting belongs in the stocks feature and is derived from the stock list model.
It must not be hidden in a REST request or a chart component.

## Target file layout

This is the planned architecture; directories not present in the current
workspace are targets rather than existing files.

```text
frontend/src/
  app/
    App.tsx
    AppShell.tsx
    env.ts
    providers/
    router/

  components/
    ui/
    charts/
    feedback/
    layouts/

  features/
    market/
      api/
      model/
      realtime/
      hooks/
      mappers/
      mocks/
      components/
      tests/

    stocks/
      api/
      model/
      realtime/
      hooks/
      mappers/
      mocks/
      components/
      tests/

    stock_detail/
      api/
      model/
      realtime/
      hooks/
      mappers/
      mocks/
      components/
      tests/

  pages/              route pages: call data hooks, compose feature components

  lib/
    http/
    query/
    realtime/
    validation/
    format/
    telemetry/
```

Feature folders are the unit of future growth. A future account or trading
feature should be added as another sibling directory rather than expanding
`App`, `MainPage`, or `StockDetailsPage`.

## Future-ready boundaries

Future login, portfolio, or trading features can add:

- A route group in the app router.
- A provider in `app/providers`.
- A feature-owned API and domain model.
- Feature-owned hooks and components.
- Route guards or layout variants.
- Realtime topics that update feature-owned Query keys.

The current architecture does not implement these features or add placeholder
authentication code.

## Testing

### Current test setup and coverage

| Concern                | Tool or approach                            |
| ---------------------- | ------------------------------------------- |
| Unit and integration   | Vitest                                      |
| Feature hook rendering | React Testing Library                       |
| API and STOMP behavior | `vi.mock` for API modules and subscriptions |
| Type safety            | `npm run typecheck`                         |

Current tests cover:

- REST snapshots followed by buffered realtime updates for market, stock-list,
  and stock-detail hooks.
- Older, equal, and newer message merge behavior, including the 60-point cap.
- Invalid market REST response and invalid stock STOMP message rejection.
- Reconnect invalidation and realtime error/retry helper behavior.

### Additional target scenarios

- Reconnect followed by a REST resnapshot with buffered-message replay.
- Loading, error, and empty states in the rendered pages.
- Symbol, price, and change sorting.
- Stock route navigation.
- Line/candle chart switching.
