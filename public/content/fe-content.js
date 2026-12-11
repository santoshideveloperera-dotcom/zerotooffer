window.FESD = [
{id:'framework',t:'How to run a frontend system design round',one:'A five-step structure for any “design the UI for X” question, and what interviewers score.',
body:`<p>Frontend system design rounds (asked at Google, Meta, Atlassian, Flipkart, Swiggy and most product companies for frontend and full-stack roles) ask you to design the <b>client side</b> of a product: its components, state, data flow, network layer and performance. The backend is a black box you design an API contract for.</p>
<h4>The five steps (spend roughly this much of a 45-minute round)</h4>
<ol>
<li><b>Requirements (5 min).</b> Core features in scope, out of scope, target devices and browsers, scale (items on screen, updates per second), offline needs, accessibility and internationalisation. Write them down.</li>
<li><b>Architecture (10 min).</b> Draw the main components (view, controller/store, client-side cache, network layer) and how data flows between them. Name the rendering strategy: client-side rendering (CSR), server-side rendering (SSR), static generation (SSG) or a mix.</li>
<li><b>Data model (5 min).</b> Shape of the client state: server data (entities, normalised by id), UI state (open menus, input values), derived data. Say where each lives (component state, a global store, URL, cache).</li>
<li><b>Interface (10 min).</b> The API between client and server (REST/GraphQL endpoints, pagination, real-time channel) and the public props/events of your key components.</li>
<li><b>Optimisations and deep dives (15 min).</b> Performance (rendering, network, bundle size), accessibility, offline and error states, security (XSS, CSRF), observability. Pick the two that matter most for <i>this</i> product and go deep.</li></ol>
<h4>What interviewers score</h4>
<ul><li><b>Problem exploration</b>: you asked the questions that change the design.</li>
<li><b>Architecture</b>: clear separation of concerns, sensible data flow.</li>
<li><b>Technical depth</b>: you know how browsers actually behave (rendering, event loop, caching, layout).</li>
<li><b>Trade-offs</b>: you named alternatives and why you chose one.</li>
<li><b>User experience</b>: loading, empty and error states, perceived performance, accessibility.</li></ul>
<h4>Topics that come up in almost every design</h4>
<ul><li><b>Rendering</b>: CSR is simple but slow first paint; SSR improves first paint and SEO but costs server work and hydration; SSG suits content that rarely changes; streaming SSR and partial hydration (islands, React Server Components) mix them.</li>
<li><b>State</b>: keep server state in a cache library (TanStack Query, SWR, RTK Query) and only true UI state in component or global stores. Normalise entities by id so one update shows everywhere.</li>
<li><b>Network</b>: debounce input, cancel stale requests with AbortController, cursor pagination, retries with backoff, optimistic updates with rollback.</li>
<li><b>Performance</b>: virtualise long lists, lazy-load routes and images, code-split, memoise expensive renders, avoid layout thrashing, measure LCP, INP and CLS.</li>
<li><b>Accessibility</b>: semantic HTML, keyboard support, focus management, ARIA roles for custom widgets, colour contrast, reduced motion.</li></ul>`},

{id:'news-feed',t:'News feed (Facebook / LinkedIn / X)',one:'Infinite scrolling, mixed post types, likes and comments that update instantly.',
body:`<h4>Requirements</h4>
<ul><li>Functional: show a feed of posts (text, images, video, links); infinite scroll; like, comment, share; create a post; new posts appear without a full reload.</li>
<li>Non-functional: fast first paint on mobile, smooth 60 fps scrolling for hundreds of posts, works on slow 3G, accessible, posts in any language.</li></ul>
<h4>Architecture</h4>
<ul><li><b>Server-rendered shell</b> plus the first page of posts (SSR) for a fast first paint; the client hydrates and takes over.</li>
<li><b>Feed list</b> (virtualised) → <b>Post</b> components chosen by type (text, image, video, poll).</li>
<li><b>Data store</b>: a normalised cache of posts and users by id; the feed holds only an ordered list of post ids.</li>
<li><b>Network layer</b>: GraphQL or REST client with request deduplication, retries and an outbox for offline actions.</li></ul>
<h4>Data model</h4>
<pre>feed:   { ids: ["p9", "p8", ...], cursor: "eyJ0IjoxNzM...", hasMore: true }
posts:  { p9: { id, authorId, type, text, media: [...], likeCount, likedByMe, commentCount, createdAt } }
users:  { u1: { id, name, avatarUrl } }
drafts: { composer: { text, attachments } }</pre>
<h4>Interface</h4>
<ul><li><code>GET /feed?cursor=…&amp;limit=10</code> → <code>{ posts, users, nextCursor }</code>. Use <b>cursor pagination</b>, not page numbers, because new posts shift offsets.</li>
<li><code>POST /posts/:id/like</code> (idempotent: send the desired state, <code>{ liked: true }</code>).</li>
<li>New-post signal over SSE or polling every 30–60 s; show a “New posts” pill instead of inserting them under the reader’s eyes.</li></ul>
<h4>Optimisations and deep dives</h4>
<ul><li><b>Infinite scroll</b>: an IntersectionObserver on a sentinel near the bottom (rootMargin ~1 screen) fetches the next page; guard against duplicate requests.</li>
<li><b>Virtualisation</b>: render only visible posts plus a buffer; measure variable heights and keep scroll position stable when images load (reserve space with aspect-ratio to avoid layout shift).</li>
<li><b>Optimistic updates</b>: flip <code>likedByMe</code> and the count immediately; roll back and show a toast if the request fails.</li>
<li><b>Media</b>: responsive images (<code>srcset</code>, WebP/AVIF), lazy loading below the fold, videos autoplay muted only when mostly visible, paused when scrolled away.</li>
<li><b>Accessibility</b>: the feed is a <code>role="feed"</code> of <code>article</code>s with <code>aria-setsize</code>/<code>aria-posinset</code>; keyboard shortcuts (j/k) to move between posts; announce “new posts available”.</li>
<li><b>Security</b>: render user text as text, never raw HTML; sanitise link previews; strict CSP.</li></ul>
<h4>Follow-ups interviewers ask</h4>
<ul><li>How do you keep a liked post consistent if it appears twice (feed and profile)? (Normalised store by id.)</li>
<li>How do you restore scroll position when the user comes back from a post? (Cache feed pages and the scroll offset per route.)</li>
<li>How would you support offline likes? (An outbox queue in IndexedDB, replayed when online.)</li></ul>`},

{id:'autocomplete',t:'Autocomplete / typeahead search',one:'Suggestions while typing: debouncing, caching, race conditions and keyboard accessibility.',
body:`<h4>Requirements</h4>
<ul><li>Functional: show suggestions as the user types; keyboard (↑ ↓ Enter Esc) and mouse selection; highlight the matched part; recent searches when empty; reusable across products (search, address, user picker).</li>
<li>Non-functional: results in under ~100 ms perceived, few network calls, works with screen readers, handles slow networks.</li></ul>
<h4>Architecture</h4>
<ul><li><b>Input</b> component → <b>controller</b> (debounce, cache, request handling) → <b>results list</b> (popup).</li>
<li>The component is configurable: a <code>fetchSuggestions(query, signal)</code> function, minimum query length, debounce time, item renderer.</li></ul>
<h4>Data model</h4>
<pre>state:  { query, open, activeIndex, status: "idle" | "loading" | "error", results: [...] }
cache:  Map&lt;query, { results, at }&gt;   // LRU, ~50 entries, TTL a few minutes</pre>
<h4>Interface</h4>
<ul><li><code>GET /suggest?q=pun&amp;limit=8</code> → <code>[{ id, label, type }]</code>; server returns prefix matches ranked by popularity.</li>
<li>Component props: <code>fetchSuggestions</code>, <code>onSelect(item)</code>, <code>renderItem</code>, <code>minChars</code>, <code>debounceMs</code>, <code>placeholder</code>.</li></ul>
<h4>Optimisations and deep dives</h4>
<ul><li><b>Debounce</b> keystrokes (150–300 ms) so typing “pune” sends one request, not four.</li>
<li><b>Race conditions</b>: responses can arrive out of order. Abort the previous request with AbortController, or tag each request and ignore any response that isn’t for the latest query.</li>
<li><b>Caching</b>: cache results per query; reuse “pun” results to filter “pune” instantly while the request is in flight. For small fixed datasets (country list), load once and filter on the client with a trie.</li>
<li><b>Accessibility</b>: the WAI-ARIA combobox pattern: <code>role="combobox"</code> on the input with <code>aria-expanded</code>, <code>aria-controls</code> and <code>aria-activedescendant</code>; the list is <code>role="listbox"</code> with <code>role="option"</code> items; announce result counts with a live region.</li>
<li><b>UX</b>: keep the input responsive (never block typing), show a spinner only after ~300 ms, handle empty and error states, close on Esc and outside click, highlight matches by splitting text (not by injecting HTML).</li>
<li><b>Mobile</b>: larger touch targets, avoid the keyboard covering results, consider a full-screen search view.</li></ul>
<h4>Follow-ups</h4>
<ul><li>How do you avoid showing results for “pu” after the user typed “pune”? (Abort or ignore stale responses.)</li>
<li>How would you rank results? (Server-side popularity plus the user’s recent selections cached locally.)</li></ul>`},

{id:'chat-ui',t:'Chat app UI (WhatsApp Web / Slack)',one:'Real-time messages, delivery states, offline sending and long conversations.',
body:`<h4>Requirements</h4>
<ul><li>Functional: list of conversations with unread counts; message thread; send text and images; typing indicator; sent/delivered/read ticks; load older messages; notifications.</li>
<li>Non-functional: messages appear instantly, nothing is lost when offline, smooth scrolling through thousands of messages, works across several tabs.</li></ul>
<h4>Architecture</h4>
<ul><li><b>Connection manager</b>: one WebSocket per user with heartbeats, reconnection with exponential backoff and jitter, and resubscription.</li>
<li><b>Message store</b>: conversations and messages normalised by id; a per-conversation ordered list of ids.</li>
<li><b>Outbox</b>: unsent messages persisted in IndexedDB.</li>
<li><b>Views</b>: conversation list, virtualised message thread (anchored at the bottom), composer.</li>
<li>Optionally a <b>SharedWorker</b> or BroadcastChannel so several tabs share one socket and stay in sync.</li></ul>
<h4>Data model</h4>
<pre>message: { id, clientId, convoId, senderId, text, media, sentAt, status: "sending" | "sent" | "delivered" | "read" | "failed" }
convo:   { id, title, members, lastMessageId, unread, typing: [userIds] }</pre>
<h4>Interface</h4>
<ul><li>WebSocket events: <code>message.new</code>, <code>message.ack</code> (maps clientId → server id), <code>receipt</code>, <code>typing</code>, <code>presence</code>.</li>
<li>REST: <code>GET /convos/:id/messages?before=&lt;cursor&gt;</code> for history; media uploaded first via a pre-signed URL, then the message references it.</li></ul>
<h4>Optimisations and deep dives</h4>
<ul><li><b>Optimistic send</b>: show the message immediately with a client-generated id and a clock icon; replace on ack; on failure mark it failed with a retry button. The clientId makes retries idempotent on the server.</li>
<li><b>Ordering and gaps</b>: use server sequence numbers per conversation; after a reconnect, fetch messages since the last sequence you have.</li>
<li><b>Scrolling</b>: stay pinned to the bottom only if the user was already there; otherwise show “New messages ↓”. Loading older messages must keep the scroll position (measure height before and after prepending).</li>
<li><b>Typing indicators</b>: throttle “typing” events to one every few seconds and expire them on the client.</li>
<li><b>Notifications</b>: update the tab title and favicon badge; use the Notifications API only with permission and only when the tab is hidden.</li>
<li><b>Security</b>: render messages as text, sanitise link previews, and treat end-to-end encryption keys as never leaving the device (if E2E is in scope).</li></ul>`},

{id:'collab-editor',t:'Collaborative document editor (Google Docs)',one:'Rich text editing with several people typing at once.',
body:`<h4>Requirements</h4>
<ul><li>Functional: rich text (headings, bold, lists, links, images); several users editing at once; live cursors with names; comments; version history; offline editing.</li>
<li>Non-functional: typing must never lag (under ~16 ms per keystroke), edits converge to the same document for everyone, large documents (100+ pages) stay responsive.</li></ul>
<h4>Architecture</h4>
<ul><li><b>Editor model</b>: a structured document tree (paragraphs, runs with marks), not raw HTML. Libraries like ProseMirror, Slate or Lexical provide this.</li>
<li><b>Collaboration engine</b>: operational transformation (OT, used by Google Docs) or a CRDT (Yjs, Automerge). Each keystroke becomes an operation applied locally first, then sent to the server.</li>
<li><b>Sync layer</b>: WebSocket to a document server; presence (cursors) sent separately and throttled.</li>
<li><b>Persistence</b>: periodic snapshots plus an operation log; offline operations queued in IndexedDB.</li></ul>
<h4>Data model</h4>
<pre>doc:      { id, version, content: tree, title }
op:       { docId, baseVersion, clientId, seq, steps: [insert/delete/format...] }
presence: { userId, name, color, cursor: { from, to } }
comment:  { id, anchor: { from, to } (re-mapped as text changes), thread: [...] }</pre>
<h4>Deep dives</h4>
<ul><li><b>OT vs CRDT</b>: OT needs a central server to transform concurrent operations but keeps documents compact; CRDTs merge without a central authority and work peer-to-peer and offline, at the cost of extra metadata per character.</li>
<li><b>Rendering</b>: only re-render the paragraphs that changed; virtualise very long documents; avoid contenteditable pitfalls by letting the editor library own the DOM.</li>
<li><b>Cursors</b>: map remote cursor positions through incoming operations so they stay attached to the right text.</li>
<li><b>Undo</b>: undo only your own operations, not other people’s.</li>
<li><b>Accessibility</b>: keyboard shortcuts with visible hints, screen-reader announcements of formatting, and remote edits that don’t steal focus.</li></ul>`},

{id:'image-gallery',t:'Image carousel and photo gallery (Instagram / Airbnb listing)',one:'Fast images, touch gestures and a lightbox, without layout shift.',
body:`<h4>Requirements</h4>
<ul><li>Functional: a grid of thumbnails; a carousel with swipe, arrows and dots; a full-screen lightbox with zoom; works with touch, mouse and keyboard.</li>
<li>Non-functional: images look sharp on any screen without wasting bandwidth; no layout shift; 60 fps swiping.</li></ul>
<h4>Architecture and interface</h4>
<ul><li>Component API: <code>&lt;Carousel images={[{src, srcSet, alt, width, height}]} initialIndex onChange loop /&gt;</code>.</li>
<li>Use native horizontal scrolling with <code>scroll-snap-type: x mandatory</code> for swiping (smooth, accessible, no JavaScript physics), plus buttons that call <code>scrollTo</code>.</li></ul>
<h4>Deep dives</h4>
<ul><li><b>Responsive images</b>: <code>srcset</code> + <code>sizes</code> so the browser picks the right width; modern formats (WebP/AVIF) via an image CDN; blurred tiny placeholders (LQIP) while loading.</li>
<li><b>Layout stability</b>: set width/height or <code>aspect-ratio</code> so the space is reserved (CLS stays near 0).</li>
<li><b>Loading strategy</b>: the first image eager with <code>fetchpriority="high"</code> (it’s often the LCP element); others <code>loading="lazy"</code>; preload the next slide when the current one settles.</li>
<li><b>Gestures</b>: pinch-zoom in the lightbox with pointer events and CSS transforms (GPU-composited), not by changing width/height.</li>
<li><b>Accessibility</b>: carousel region with a label, slides announced as “3 of 8”, real buttons for previous/next, no auto-advance (or pause on hover/focus and respect reduced motion), alt text on every image, focus trapped inside the lightbox and returned when it closes.</li></ul>`},

{id:'ecommerce',t:'E-commerce product page and checkout (Amazon / Flipkart)',one:'SEO, speed on slow phones, variant selection, cart and a safe checkout.',
body:`<h4>Requirements</h4>
<ul><li>Functional: product details, images, price, variants (size/colour), stock, reviews, add to cart, cart drawer, checkout with address and payment (UPI, cards).</li>
<li>Non-functional: indexable by search engines, fast on low-end Android phones, correct prices always, no double orders.</li></ul>
<h4>Architecture</h4>
<ul><li><b>SSR or SSG with revalidation</b> for the product page (SEO, fast LCP); price and stock fetched fresh on the client or with short revalidation, because they change often.</li>
<li><b>Islands</b>: the page is mostly static HTML; only the variant picker, add-to-cart and reviews hydrate.</li>
<li><b>Cart</b>: server-side cart keyed by user/session, mirrored in a client store; synced across tabs.</li></ul>
<h4>Data model and interface</h4>
<pre>product: { id, title, images, variants: [{ sku, size, colour, price, stock }], rating }
cart:    { id, items: [{ sku, qty, priceAtAdd }], totals }
GET  /products/:id          POST /cart/items { sku, qty }
POST /checkout { cartId, addressId, paymentMethod, idempotencyKey }</pre>
<h4>Deep dives</h4>
<ul><li><b>Performance</b>: ship minimal JavaScript, defer third-party scripts (analytics, chat widgets), use an image CDN, prefetch the cart and checkout routes when the user shows intent (hover, add to cart).</li>
<li><b>Variants</b>: reflect the selected variant in the URL (shareable, back button works); disable unavailable combinations.</li>
<li><b>Checkout correctness</b>: the server recalculates prices and stock; the client never trusts its own totals. Send an <b>idempotency key</b> so a double-click or retry can’t create two orders; disable the Pay button while in flight.</li>
<li><b>Payments</b>: use the payment provider’s hosted fields or SDK so card numbers never touch your code (PCI scope); handle UPI intent/collect flows and redirect returns; poll or listen for the final payment status.</li>
<li><b>Resilience</b>: if reviews or recommendations fail, the page still works (error boundaries per section).</li>
<li><b>SEO</b>: structured data (Product schema), canonical URLs for variants, server-rendered text.</li></ul>`},

{id:'video-player',t:'Video streaming player (YouTube / Netflix)',one:'Adaptive bitrate streaming, fast start, and a player that works everywhere.',
body:`<h4>Requirements</h4>
<ul><li>Functional: play/pause, seek with thumbnails, quality selection, captions, playback speed, picture-in-picture, resume where you left off.</li>
<li>Non-functional: start playing in under ~2 s, no stalls on variable mobile networks, works on TVs and low-end devices, accessible controls.</li></ul>
<h4>Architecture</h4>
<ul><li>Videos are pre-encoded into several bitrates and cut into 2–6 s <b>segments</b> described by a manifest (HLS <code>.m3u8</code> or DASH <code>.mpd</code>), served from a CDN.</li>
<li>The player uses <b>Media Source Extensions</b> (via hls.js, dash.js or Shaka Player) to fetch segments and append them to a <code>&lt;video&gt;</code> buffer; Safari plays HLS natively.</li>
<li>An <b>ABR controller</b> picks the next segment’s quality from measured bandwidth and current buffer level.</li>
<li>Custom controls layer over the video element; analytics records start time, rebuffering and quality switches.</li></ul>
<h4>Deep dives</h4>
<ul><li><b>Fast start</b>: begin at a low bitrate, preconnect to the CDN, preload the manifest and first segment on hover/intent.</li>
<li><b>Adaptive bitrate</b>: bandwidth-based (throughput estimates) vs buffer-based (keep the buffer above a target) algorithms; avoid oscillating between qualities.</li>
<li><b>Seeking</b>: thumbnail sprites (a grid image plus a VTT map) for scrub previews; jump to the nearest segment.</li>
<li><b>DRM</b>: Encrypted Media Extensions with Widevine/FairPlay/PlayReady for paid content.</li>
<li><b>Accessibility</b>: keyboard shortcuts (space, arrows, f, m, c), captions with WebVTT, labelled buttons, focus visible over video.</li>
<li><b>Resume</b>: save position every few seconds (debounced) locally and to the server.</li></ul>`},

{id:'dashboard',t:'Analytics dashboard with large data tables (Grafana / Stripe dashboard)',one:'Many widgets, big tables, filters in the URL and live updates.',
body:`<h4>Requirements</h4>
<ul><li>Functional: charts and KPI tiles; a data table with sorting, filtering, column resizing and 100,000+ rows; date range and filters shared by all widgets; export CSV; auto-refresh.</li>
<li>Non-functional: interactions under 100 ms, the page doesn’t freeze while processing data, shareable links, keyboard accessible.</li></ul>
<h4>Architecture</h4>
<ul><li><b>Filters in the URL</b> (date range, segments) as the single source of truth: shareable, bookmarkable, back button works.</li>
<li>Each <b>widget</b> fetches its own query through a cache layer keyed by (widget, filters), so widgets load independently and failures are isolated.</li>
<li>Heavy transforms (aggregations, sorting large datasets, CSV generation) run in a <b>Web Worker</b> to keep the main thread free.</li></ul>
<h4>Deep dives</h4>
<ul><li><b>Big tables</b>: server-side sorting, filtering and cursor pagination for huge data; for a few hundred thousand rows already on the client, virtualise rows and columns (only visible cells are in the DOM) and keep a sticky header.</li>
<li><b>Charts</b>: SVG for a few thousand points (accessible, crisp), Canvas or WebGL for hundreds of thousands; downsample time series (e.g. LTTB) before drawing.</li>
<li><b>Live updates</b>: poll or subscribe; merge updates without resetting the user’s scroll, selection or open menus; pause updates while the user is interacting.</li>
<li><b>Layout</b>: a responsive grid of widgets; lazy-render widgets below the fold with IntersectionObserver.</li>
<li><b>Accessibility</b>: tables are real <code>table</code> elements (or a correct ARIA grid) with keyboard navigation; charts have text summaries and data-table alternatives.</li></ul>`}
];
