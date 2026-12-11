window.HLD_TOPICS=(window.HLD_TOPICS||[]).concat([
{id:'scalability',cat:'Foundations',t:'Scalability: vertical vs horizontal',sum:'How a system keeps working as users, data and traffic grow.',
def:'Scalability is the ability to handle more load by adding resources. <b>Vertical scaling</b> (scale up) means a bigger machine. <b>Horizontal scaling</b> (scale out) means more machines sharing the work.',
ex:'A food-delivery app runs on one 8-core server. At dinner peak it hits 90% CPU. Scaling up means moving to a 64-core server; scaling out means running 10 smaller servers behind a load balancer.',
body:`<h4>Vertical scaling</h4><ul><li>Simple: no code changes, no distributed problems.</li><li>Has a hard ceiling (the biggest machine you can buy) and the price grows faster than the power.</li><li>Still one machine, so still a single point of failure.</li></ul>
<h4>Horizontal scaling</h4><ul><li>Practically no ceiling, and cheap commodity machines.</li><li>Needs <b>stateless</b> servers: anything a request needs (sessions, files, carts) must live in a shared store like Redis or a database, not in one server’s memory.</li><li>Brings new problems: load balancing, data consistency, partial failures, deployments across many machines.</li></ul>
<h4>What to scale, in order</h4><ol><li><b>App tier</b> first: easy to scale out once stateless.</li><li><b>Reads</b> next: caches, CDNs and read replicas.</li><li><b>Writes</b> last and hardest: sharding, queues to smooth spikes, or a distributed database.</li></ol>
<h4>Scale cube</h4><p>Three axes: X = clone the same service (horizontal copies), Y = split by function (microservices), Z = split by data (sharding by user, region or tenant).</p>`,
pit:['Scaling out servers that still keep sessions in memory: users get logged out randomly.','Adding app servers when the real bottleneck is the database.','Sharding too early, before a bigger machine or a cache would have been enough.'],
say:'“The app tier is stateless, so we scale it horizontally; the database scales reads with replicas first and writes with sharding only when needed.”',
links:[['Scalability (Wikipedia)','https://en.wikipedia.org/wiki/Scalability'],['Stateless processes (The Twelve-Factor App)','https://12factor.net/processes']]},

{id:'latency',cat:'Foundations',t:'Latency, throughput and percentiles',sum:'How fast one request is, how many you handle, and why averages lie.',
def:'<b>Latency</b> is how long one request takes. <b>Throughput</b> is how many requests per second the system completes. <b>Percentiles</b> (p50, p95, p99) describe the latency most users actually feel.',
ex:'Your API’s average latency is 80 ms, but p99 is 2 seconds. One request in a hundred takes 2 seconds, and a page that makes 50 API calls hits that slow one most of the time.',
body:`<h4>Why percentiles, not averages</h4><p>Averages hide the slow tail. p50 is the typical request; p99 is what your unluckiest 1% see. Heavy users make the most requests, so they hit the tail most often. SLOs are usually written on p95 or p99.</p>
<h4>Tail latency amplification</h4><p>If one page fans out to 100 backend calls and each has a 1% chance of being slow, about 63% of pages will be slow. Fixes: hedged requests (send a second copy after a short wait), timeouts, and fewer fan-out calls.</p>
<h4>Little’s law</h4><p><b>Concurrent requests = throughput × latency.</b> At 1,000 requests/sec with 200 ms latency, about 200 requests are in flight at once, which tells you how many threads, connections or containers you need.</p>
<h4>Latency numbers to remember</h4><ul><li>Memory read: ~100 ns</li><li>SSD random read: ~100 µs</li><li>Round trip in one data centre: ~0.5 ms</li><li>Disk seek (HDD): ~10 ms</li><li>Round trip India ↔ US: ~150–250 ms</li></ul>`,
pit:['Reporting only averages.','Ignoring that latency rises sharply as utilisation nears 100% (queues build up).','Making many serial network calls where parallel calls would do.'],
say:'“Target p99 under 200 ms for reads; we keep fan-out low and set timeouts on every dependency.”',
links:[['The Tail at Scale (Communications of the ACM)','https://cacm.acm.org/research/the-tail-at-scale/'],['Little’s law (Wikipedia)','https://en.wikipedia.org/wiki/Little%27s_law']]},

{id:'availability',cat:'Foundations',t:'Availability, SLAs and the nines',sum:'How much downtime is allowed, and how redundancy buys uptime.',
def:'<b>Availability</b> is the share of time a system works. It’s written in “nines”: 99.9% is three nines. An <b>SLI</b> is what you measure, an <b>SLO</b> is your target, and an <b>SLA</b> is the promise to customers, usually with penalties.',
ex:'A payments API promises 99.99%. That allows about 4.3 minutes of downtime a month, so one bad 10-minute deploy breaks the promise.',
body:`<h4>Downtime budgets</h4><ul><li>99% → ~3.65 days a year</li><li>99.9% → ~8.8 hours a year (~43 min a month)</li><li>99.99% → ~53 minutes a year (~4.3 min a month)</li><li>99.999% → ~5 minutes a year</li></ul>
<h4>Series vs parallel</h4><p>Components that <b>all</b> must work multiply: two 99.9% services in a chain give about 99.8%. Redundant copies where <b>any one</b> is enough add up: two independent 99% copies give 99.99%.</p>
<h4>How to raise availability</h4><ul><li>Remove single points of failure: two or more of everything (servers, zones, load balancers, database with failover).</li><li>Detect failure fast (health checks) and fail over automatically.</li><li>Degrade gracefully: show cached data or hide a feature instead of failing the whole page.</li><li>Safer changes: canary deploys, feature flags, quick rollback. Most outages come from changes.</li></ul>
<h4>Error budgets</h4><p>With a 99.9% SLO you may “spend” 0.1% on failures. If the budget is used up, the team slows releases and works on reliability.</p>`,
pit:['Promising five nines for a system with one database.','Forgetting dependencies: your uptime can’t beat the uptime of services you call synchronously.','Counting planned maintenance as “not downtime” when users still can’t use the product.'],
say:'“For 99.99% we need redundancy at every layer across at least two zones, automatic failover, and canary deploys.”',
links:[['Service level objectives (Google SRE book)','https://sre.google/sre-book/service-level-objectives/'],['High availability (Wikipedia)','https://en.wikipedia.org/wiki/High_availability']]},

{id:'cap',cat:'Foundations',t:'CAP and PACELC',sum:'During a network partition you must choose consistency or availability; otherwise, latency or consistency.',
def:'<b>CAP</b>: when a network partition splits your nodes, a distributed system can stay <b>Consistent</b> (every read sees the latest write) or <b>Available</b> (every request gets an answer), not both. <b>PACELC</b> adds: <b>E</b>lse, with no partition, you trade <b>L</b>atency against <b>C</b>onsistency.',
ex:'Two bank replicas in Mumbai and Delhi lose contact. A CP system refuses withdrawals in Delhi until it can confirm the balance. An AP shopping cart accepts “add to cart” in both cities and merges later.',
body:`<h4>Partitions are not optional</h4><p>Networks fail, so P will happen. The real question is what your system does during one: refuse some requests (CP) or answer with possibly stale data (AP).</p>
<h4>Choosing per feature</h4><ul><li><b>CP</b>: balances, payments, inventory, seat booking, unique usernames, leader election.</li><li><b>AP</b>: likes, view counts, feeds, carts, presence, recommendations.</li></ul>
<h4>PACELC in practice</h4><p>Even without failures, waiting for replicas across regions costs latency. Systems like DynamoDB or Cassandra default to low latency with eventual consistency, but let you ask for stronger reads when needed. Spanner pays latency for strong consistency everywhere.</p>
<h4>Tunable consistency</h4><p>With N replicas, a write waits for W acks and a read asks R replicas. If R + W &gt; N, every read overlaps the latest write.</p>`,
pit:['Saying “we pick CA”: you can’t opt out of partitions in a distributed system.','Applying one consistency choice to the whole product instead of per feature.','Treating CAP consistency as the same thing as ACID consistency (it isn’t).'],
say:'“Payments are CP; likes and feeds are AP with eventual consistency. Cross-region, we accept extra latency only for the money path.”',
links:[['CAP theorem (Wikipedia)','https://en.wikipedia.org/wiki/CAP_theorem'],['PACELC theorem (Wikipedia)','https://en.wikipedia.org/wiki/PACELC_theorem']]},

{id:'consistency',cat:'Foundations',t:'Consistency models',sum:'From strong to eventual: what a reader is guaranteed to see.',
def:'A consistency model is the promise a system makes about what reads return after writes, especially when there are several copies of the data.',
ex:'You change your profile photo, refresh, and still see the old one for 3 seconds. The system is eventually consistent and didn’t guarantee read-your-writes.',
body:`<h4>From strongest to weakest</h4><ul><li><b>Linearizable (strong)</b>: the system behaves like one copy; once a write is done, every later read sees it. Needed for locks, leader election and balances. Costs latency and availability.</li><li><b>Sequential</b>: everyone sees operations in the same order, though not necessarily real-time order.</li><li><b>Causal</b>: if one event caused another (a reply to a comment), everyone sees them in that order. Unrelated events can appear in any order.</li><li><b>Read-your-writes</b>: you always see your own updates. Usually fixed by reading your recent data from the primary or pinning you to one replica.</li><li><b>Monotonic reads</b>: you never see data go backwards in time between refreshes.</li><li><b>Eventual</b>: if writes stop, all copies converge eventually. Fast and highly available, but reads can be stale.</li></ul>
<h4>Converging conflicting writes</h4><p>Last-write-wins (simple, loses data), version vectors (detect conflicts), or CRDTs (data types that merge automatically, like counters and sets).</p>`,
pit:['Using eventual consistency for money or inventory.','Forgetting read-your-writes: users think their action failed and retry it.','Using last-write-wins with drifting clocks.'],
say:'“Feeds are eventually consistent, but a user always sees their own posts: we read their recent writes from the primary.”',
links:[['Consistency model (Wikipedia)','https://en.wikipedia.org/wiki/Consistency_model'],['Jepsen consistency models','https://jepsen.io/consistency']]},

{id:'tcp-udp',cat:'Networking',t:'TCP, UDP and QUIC',sum:'Reliable ordered streams versus fast best-effort packets.',
def:'<b>TCP</b> gives a reliable, ordered byte stream with a connection handshake. <b>UDP</b> sends independent packets with no guarantees. <b>QUIC</b> (used by HTTP/3) builds reliable streams on top of UDP.',
ex:'Loading a bank statement uses TCP: every byte must arrive in order. A video call uses UDP: a lost packet is better skipped than waited for.',
body:`<h4>TCP</h4><ul><li>3-way handshake before data flows (one round trip), plus TLS on top.</li><li>Retransmits lost packets, keeps order, and controls congestion.</li><li>Head-of-line blocking: one lost packet stalls everything behind it on that connection.</li></ul>
<h4>UDP</h4><ul><li>No handshake, no retransmits, no ordering.</li><li>Used for DNS, video and voice calls, games, metrics.</li><li>Your application handles loss if it cares.</li></ul>
<h4>QUIC</h4><ul><li>Runs over UDP with built-in TLS 1.3, so connecting is faster (0–1 round trips).</li><li>Independent streams: one lost packet only stalls its own stream.</li><li>Survives network changes (Wi-Fi to mobile data) via connection IDs.</li></ul>`,
pit:['Opening a new TCP connection per request instead of reusing connections (keep-alive and pooling).','Using TCP for real-time media where late data is useless.'],
say:'“APIs use HTTPS over TCP or HTTP/3; real-time audio and video use UDP-based WebRTC.”',
links:[['Transmission Control Protocol (Wikipedia)','https://en.wikipedia.org/wiki/Transmission_Control_Protocol'],['QUIC (Wikipedia)','https://en.wikipedia.org/wiki/QUIC']]},

{id:'dns-deep',cat:'Networking',t:'DNS in depth',sum:'How names become addresses, and how DNS routes traffic globally.',
def:'DNS translates a domain name into an IP address through a hierarchy of servers, with caching at every step.',
ex:'For shop.in, your phone asks a resolver. The resolver asks a root server, then the .in servers, then shop.in’s own name servers, and caches the answer for its TTL, for example 300 seconds.',
body:`<h4>Record types</h4><ul><li><b>A / AAAA</b>: name → IPv4 / IPv6 address.</li><li><b>CNAME</b>: alias to another name.</li><li><b>MX</b>: mail servers. <b>TXT</b>: verification and email security. <b>NS</b>: who is authoritative.</li></ul>
<h4>Traffic routing with DNS</h4><ul><li><b>GeoDNS / latency-based</b>: return the nearest region’s address.</li><li><b>Weighted</b>: send 10% of users to a new region (a canary).</li><li><b>Failover</b>: health checks remove a dead region from answers.</li></ul>
<h4>TTL trade-off</h4><p>Long TTLs mean fewer lookups but slow failover, since clients keep old answers. Short TTLs (30–60 s) speed up failover but add lookups. Some clients ignore TTLs, so DNS failover is never instant.</p>
<h4>Anycast</h4><p>The same IP is announced from many locations, and internet routing delivers each user to the nearest one. CDNs and public DNS resolvers use this.</p>`,
pit:['Relying on DNS for second-level failover.','Forgetting DNS is itself a dependency: use a reliable provider, or two.'],
say:'“Latency-based DNS sends users to the nearest healthy region, with a 60-second TTL for failover.”',
links:[['What is DNS? (Cloudflare)','https://www.cloudflare.com/learning/dns/what-is-dns/'],['Anycast (Wikipedia)','https://en.wikipedia.org/wiki/Anycast']]},

{id:'http',cat:'Networking',t:'HTTP/1.1, HTTP/2, HTTP/3 and TLS',sum:'How web requests travel, and what each version improved.',
def:'HTTP is the request/response protocol of the web. Each version mainly changes how requests share connections. TLS encrypts the traffic (HTTPS).',
ex:'A product page needs 80 files. Over HTTP/1.1 the browser opens about 6 connections and queues the rest; HTTP/2 sends all 80 over one connection at once.',
body:`<h4>Versions</h4><ul><li><b>HTTP/1.1</b>: one request at a time per connection. Browsers open ~6 connections per site.</li><li><b>HTTP/2</b>: many streams over one TCP connection, compressed headers. A lost TCP packet still stalls all streams.</li><li><b>HTTP/3</b>: HTTP over QUIC (UDP). No TCP head-of-line blocking, faster setup, better on mobile networks.</li></ul>
<h4>Key headers for system design</h4><ul><li><b>Cache-Control / ETag</b>: let browsers and CDNs cache safely.</li><li><b>Idempotency-Key</b>: makes retried POSTs safe (payments).</li><li><b>Retry-After</b>: tells clients when to try again after 429 or 503.</li></ul>
<h4>Status codes worth knowing</h4><p>200, 201, 204, 301/302, 304, 400, 401, 403, 404, 409, 429, 500, 502, 503, 504.</p>
<h4>TLS</h4><p>The handshake proves the server’s identity with a certificate and agrees on keys. TLS 1.3 needs only one round trip. It’s usually terminated at the load balancer or CDN.</p>`,
pit:['Using GET for actions that change data (crawlers and prefetchers will trigger them).','No caching headers on static files.'],
say:'“Public traffic is HTTPS, terminated at the edge; static assets carry long Cache-Control headers and content hashes in their names.”',
links:[['An overview of HTTP (MDN)','https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview'],['HTTP caching (MDN)','https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching']]},

{id:'api-styles',cat:'Networking',t:'REST, gRPC and GraphQL',sum:'Three ways to design the API between clients and services.',
def:'<b>REST</b> exposes resources over HTTP with standard verbs. <b>gRPC</b> calls remote functions using compact binary messages over HTTP/2. <b>GraphQL</b> lets the client ask for exactly the fields it needs in one query.',
ex:'A mobile app shows a restaurant, its menu and reviews. REST might need 3 calls; GraphQL gets all three in one query; internally, services talk to each other with gRPC.',
body:`<h4>REST</h4><ul><li>Resources and verbs: GET /orders/42, POST /orders.</li><li>Cache-friendly, simple, universal. Pagination with cursors.</li><li>Can over-fetch or under-fetch for complex screens.</li></ul>
<h4>gRPC</h4><ul><li>Contract defined in .proto files; client code is generated.</li><li>Fast binary encoding, streaming in both directions, deadlines built in.</li><li>Best between internal services; browsers need a proxy.</li></ul>
<h4>GraphQL</h4><ul><li>One endpoint, flexible queries, typed schema.</li><li>Harder to cache at the HTTP level; one expensive query can overload the server, so limit query depth and cost.</li><li>Watch the N+1 problem in resolvers; batch with DataLoader-style batching.</li></ul>
<h4>API design basics for interviews</h4><ul><li>Name the core endpoints and their request and response fields.</li><li>Use cursor pagination for feeds, and idempotency keys for creates and payments.</li><li>Version the API (/v1) and rate-limit public endpoints.</li></ul>`,
pit:['Offset pagination on huge, changing lists (slow and shifts as new items arrive).','Chatty APIs: 20 calls to render one screen.'],
say:'“Public REST API with cursor pagination; internal services use gRPC with deadlines.”',
links:[['Introduction to gRPC (grpc.io)','https://grpc.io/docs/what-is-grpc/introduction/'],['Introduction to GraphQL (graphql.org)','https://graphql.org/learn/']]},

{id:'realtime',cat:'Networking',t:'Polling, long polling, SSE, WebSockets and WebRTC',sum:'Ways for a server to get new data to clients quickly.',
def:'Techniques for pushing updates to clients: from repeatedly asking (polling) to keeping a permanent two-way connection open (WebSockets) or connecting peers directly (WebRTC).',
ex:'A cricket score app: polling asks “any update?” every 5 seconds; SSE streams each ball as it happens; a chat app uses WebSockets because both sides send messages.',
body:`<h4>Options</h4><ul><li><b>Short polling</b>: ask every few seconds. Simple, but wasteful and delayed.</li><li><b>Long polling</b>: the server holds the request open until there’s news, then the client asks again. Works everywhere.</li><li><b>Server-Sent Events (SSE)</b>: one long HTTP response that streams events from server to client. One-way, auto-reconnects, simple.</li><li><b>WebSockets</b>: a full two-way connection. Best for chat, games and collaboration.</li><li><b>WebRTC</b>: peer-to-peer audio, video and data over UDP, with servers only to help connect (signalling, STUN/TURN).</li></ul>
<h4>Scaling persistent connections</h4><ul><li>Each server holds tens or hundreds of thousands of open connections; memory and file descriptors are the limit.</li><li>You need a <b>connection registry</b> (user → server), often in Redis.</li><li>To deliver a message to a user on another server, publish through pub/sub (Redis, Kafka) to that server.</li><li>Heartbeats detect dead connections; clients reconnect with backoff and fetch what they missed by sequence number.</li></ul>`,
pit:['Using WebSockets when SSE or polling would do.','Sticky state with no plan for reconnecting after a deploy.'],
say:'“Clients keep a WebSocket to a gateway fleet; a Redis registry maps users to gateways, and pub/sub routes messages between them.”',
links:[['The WebSocket API (MDN)','https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API'],['Server-sent events (MDN)','https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events']]},

{id:'cdn-deep',cat:'Networking',t:'CDNs in depth',sum:'Edge caching, origin shielding, invalidation and what a CDN can cache.',
def:'A content delivery network is a fleet of edge servers worldwide that cache and serve content close to users, and protect your origin servers.',
ex:'A new trailer is released. Ten million viewers fetch the video segments from nearby edge servers; your origin storage serves each segment only a few times.',
body:`<h4>Pull vs push</h4><ul><li><b>Pull CDN</b>: on a miss, the edge fetches from your origin and caches it for the TTL. Common default.</li><li><b>Push CDN</b>: you upload content to the CDN ahead of time. Good for big, predictable files.</li></ul>
<h4>Caching rules</h4><ul><li>Controlled by Cache-Control headers and the cache key (URL, plus chosen headers or cookies).</li><li>Use versioned file names (app.3f9a.js) so you can cache forever and never invalidate.</li><li>Purge or invalidate when content changes; it takes seconds to minutes to spread.</li></ul>
<h4>Origin shield</h4><p>A middle cache layer so that 300 edge locations don’t all hit your origin on the same miss.</p>
<h4>Beyond static files</h4><ul><li>Cache public API responses for a few seconds (micro-caching).</li><li>Run code at the edge (edge functions) for redirects, auth checks, A/B tests.</li><li>Absorbs DDoS traffic and terminates TLS near users.</li></ul>`,
pit:['Caching personalised pages under a shared key: users see each other’s data.','Forgetting invalidation when prices or content change.'],
say:'“Static and media go through the CDN with versioned URLs; hot public API responses get a 5-second edge cache.”',
links:[['What is a CDN? (Cloudflare)','https://www.cloudflare.com/learning/cdn/what-is-a-cdn/'],['Content delivery network (Wikipedia)','https://en.wikipedia.org/wiki/Content_delivery_network']]},

{id:'load-balancing-deep',cat:'Networking',t:'Load balancing in depth',sum:'L4 vs L7, algorithms, health checks and keeping the balancer itself available.',
def:'A load balancer spreads requests across a pool of servers, removes unhealthy ones, and gives clients a single stable address.',
ex:'Black Friday traffic doubles. New servers join the pool behind the load balancer within minutes, and a server that crashes is out of rotation within 10 seconds.',
body:`<h4>Layer 4 vs layer 7</h4><ul><li><b>L4</b> works on TCP/UDP connections: very fast, protocol-agnostic, can’t see URLs.</li><li><b>L7</b> understands HTTP: routes by path, host or header; terminates TLS; can retry and rewrite.</li></ul>
<h4>Algorithms</h4><ul><li><b>Round robin</b> (optionally weighted): simple, fine when requests cost the same.</li><li><b>Least connections / least response time</b>: better when request cost varies.</li><li><b>Hash-based</b> (on IP, user ID or URL): keeps a client on the same server, which helps local caches. Use consistent hashing so adding a server moves few keys.</li><li><b>Power of two choices</b>: pick two servers at random and send to the less busy one. Simple and very effective.</li></ul>
<h4>Health checks and draining</h4><p>Active checks call /health every few seconds. Before removing a server (deploys), drain it: stop new requests and let current ones finish.</p>
<h4>Avoiding a single point of failure</h4><p>Run balancers in pairs (active-passive with a floating IP) or use a managed balancer spread across zones; DNS points at several balancer addresses.</p>`,
pit:['Sticky sessions that hide state in servers.','Health checks that only test “process is up” and not dependencies.','Retrying non-idempotent requests at the load balancer.'],
say:'“An L7 balancer per region with least-connections routing, health checks, and connection draining during deploys.”',
links:[['What is load balancing? (Cloudflare)','https://www.cloudflare.com/learning/performance/what-is-load-balancing/'],['Load balancing (Wikipedia)','https://en.wikipedia.org/wiki/Load_balancing_(computing)']]},

{id:'gateway-proxy',cat:'Networking',t:'Proxies and API gateways',sum:'Forward proxies, reverse proxies and gateways: who sits in the middle, and why.',
def:'A <b>forward proxy</b> acts on behalf of clients (an office internet filter). A <b>reverse proxy</b> acts on behalf of servers (Nginx in front of your app). An <b>API gateway</b> is a reverse proxy specialised for APIs: auth, quotas, routing and transformation.',
ex:'Nginx in front of three Node.js servers serves static files, compresses responses and forwards /api calls. In a microservices setup, an API gateway checks the JWT and routes /orders to the order service.',
body:`<h4>What a reverse proxy does</h4><ul><li>TLS termination, compression, static files, request buffering.</li><li>Load balancing and retries.</li><li>Hides internal topology from the internet.</li></ul>
<h4>What an API gateway adds</h4><ul><li>Authentication and authorisation checks in one place.</li><li>Rate limits and quotas per API key.</li><li>Request routing to many services, versioning, request and response shaping.</li><li><b>Backend for frontend (BFF)</b>: a gateway tailored to one client (mobile vs web) that combines several service calls.</li></ul>
<h4>Sidecars and service mesh</h4><p>Inside a cluster, a proxy beside each service (sidecar) handles retries, mTLS and metrics for service-to-service calls. A service mesh manages all these sidecars centrally.</p>`,
pit:['Putting business logic in the gateway: it becomes a bottleneck every team must change.','A single gateway instance (single point of failure).'],
say:'“An API gateway handles auth and quotas; services stay focused on business logic.”',
links:[['What is an API gateway? (Cloudflare)','https://www.cloudflare.com/learning/security/api/what-is-an-api-gateway/'],['Reverse proxy (Wikipedia)','https://en.wikipedia.org/wiki/Reverse_proxy']]},

{id:'sql-nosql',cat:'Data',t:'SQL vs NoSQL: choosing a database',sum:'Relational, key-value, document, wide-column, graph: what each is good at.',
def:'<b>Relational (SQL)</b> databases store tables with a schema and support joins and transactions. <b>NoSQL</b> is a family of databases that trade some of that for scale or flexibility: key-value, document, wide-column and graph stores.',
ex:'An e-commerce site keeps orders and payments in PostgreSQL (transactions matter), sessions in Redis (key-value), product reviews in MongoDB (flexible documents), and click events in Cassandra (huge write volume).',
body:`<h4>Families</h4><ul><li><b>Relational</b> (PostgreSQL, MySQL): joins, ACID transactions, strong consistency. Default choice.</li><li><b>Key-value</b> (DynamoDB, Redis): lookups by key, massive scale, simple model.</li><li><b>Document</b> (MongoDB): JSON-like documents, flexible schema, good for nested data read together.</li><li><b>Wide-column</b> (Cassandra, HBase, Bigtable): rows partitioned by key, very high write throughput, queries designed around the partition key.</li><li><b>Graph</b> (Neo4j): relationships and multi-hop traversals.</li><li><b>Time-series</b> and <b>search</b> engines are specialised stores covered in their own topics.</li></ul>
<h4>How to choose</h4><ol><li>What are the access patterns? Lookups by key, ranges, joins, full-text, graph walks?</li><li>Do you need multi-row transactions?</li><li>Read/write ratio and volume: can one machine hold it?</li><li>Consistency needs per feature.</li><li>Team experience and operating cost.</li></ol>
<h4>Modern reality</h4><p>Many systems use several stores (polyglot persistence). “NewSQL” databases (Spanner, CockroachDB) offer SQL and transactions while scaling horizontally.</p>`,
pit:['Choosing NoSQL “because it scales” when the data is relational and small.','Designing a Cassandra table without knowing the queries first.'],
say:'“Orders need transactions, so Postgres; the activity log is huge and append-only, so a wide-column store partitioned by user.”',
links:[['What is NoSQL? (AWS)','https://aws.amazon.com/nosql/'],['NoSQL (Wikipedia)','https://en.wikipedia.org/wiki/NoSQL']]},

{id:'indexes',cat:'Data',t:'Indexes: B-trees and LSM trees',sum:'How databases find rows fast, and the two storage engine designs behind them.',
def:'An index is an extra data structure that lets a database find rows without scanning the whole table. Most databases use <b>B-trees</b> (read-optimised) or <b>LSM trees</b> (write-optimised).',
ex:'Finding a user by email in 100 million rows: without an index, a full scan takes seconds; with a B-tree index, it’s about 4 page reads, under a millisecond.',
body:`<h4>B-tree</h4><ul><li>A balanced tree of fixed-size pages; lookups take O(log n) page reads.</li><li>Updates happen in place. Great for read-heavy workloads and range queries.</li><li>Used by PostgreSQL, MySQL InnoDB and most relational databases.</li></ul>
<h4>LSM tree (log-structured merge)</h4><ul><li>Writes go to an in-memory table and a write-ahead log, then flush to sorted files on disk (SSTables).</li><li>Background compaction merges files. Bloom filters skip files that can’t contain a key.</li><li>Very fast writes; reads may check several files. Used by Cassandra, RocksDB, LevelDB, HBase.</li></ul>
<h4>Index design</h4><ul><li><b>Composite index</b> (a, b): order matters; it helps queries on a, or a and b, but not b alone.</li><li><b>Covering index</b>: includes every column the query needs, so the table isn’t touched.</li><li>Every index slows writes and uses space, so index what you query.</li><li>Use EXPLAIN to see whether the query actually uses the index.</li></ul>`,
pit:['Indexing every column.','Functions on indexed columns (WHERE LOWER(email) = …) that make the index unusable.','Leading wildcards: LIKE "%term" can’t use a B-tree.'],
say:'“Lookups are by (user_id, created_at), so a composite index serves the timeline query; the write-heavy event store uses an LSM-based database.”',
links:[['B-tree (Wikipedia)','https://en.wikipedia.org/wiki/B-tree'],['Log-structured merge-tree (Wikipedia)','https://en.wikipedia.org/wiki/Log-structured_merge-tree']]},

{id:'replication',cat:'Data',t:'Replication: leaders, followers and quorums',sum:'Keeping copies of data for availability and read scaling.',
def:'Replication keeps copies of the same data on several machines, so the system survives failures and can serve more reads.',
ex:'A primary database in one zone streams every change to two replicas in other zones. Reads go to replicas; if the primary dies, one replica is promoted in about 30 seconds.',
body:`<h4>Single-leader</h4><ul><li>All writes go to the leader; followers apply its change log.</li><li><b>Synchronous</b> replication: no data loss on failover, but writes wait for a follower. <b>Asynchronous</b>: fast writes, but recent writes can be lost if the leader dies.</li><li>Most relational databases work this way.</li></ul>
<h4>Multi-leader</h4><ul><li>Each region has a leader that accepts writes; leaders sync with each other.</li><li>Low-latency writes everywhere, but concurrent edits conflict and must be resolved.</li></ul>
<h4>Leaderless (Dynamo-style)</h4><ul><li>Clients write to N replicas and wait for W acks; reads ask R replicas.</li><li>Repair stale copies with read repair and background anti-entropy (Merkle trees).</li><li>Used by Cassandra and DynamoDB-style systems.</li></ul>
<h4>Replication lag problems</h4><ul><li>Read-your-writes: read your own recent writes from the leader.</li><li>Monotonic reads: keep a user on one replica.</li><li>Failover risks: split brain (two leaders), so use fencing tokens and consensus to elect leaders.</li></ul>`,
pit:['Treating replicas as backups (a bad delete is replicated instantly).','Sending writes to read replicas.','Ignoring lag in features where users expect to see their change.'],
say:'“Single-leader Postgres with one synchronous replica in another zone for zero data loss, plus async read replicas.”',
links:[['Replication (computing) (Wikipedia)','https://en.wikipedia.org/wiki/Replication_(computing)'],['High availability, load balancing and replication (PostgreSQL docs)','https://www.postgresql.org/docs/current/high-availability.html']]},

{id:'sharding',cat:'Data',t:'Sharding and partitioning',sum:'Splitting data across machines, choosing a shard key, and rebalancing.',
def:'Sharding (horizontal partitioning) splits a dataset across several databases so that each holds a part. Each shard is usually replicated too.',
ex:'A chat app with 5 billion messages shards by conversation_id: all messages of one chat live on one shard, so loading a chat is a single-shard query.',
body:`<h4>Strategies</h4><ul><li><b>Hash</b>: shard = hash(key) mod N, or consistent hashing. Even spread, but range queries hit every shard.</li><li><b>Range</b>: A–F on shard 1, and so on, or by time. Good for range scans, risk of hotspots (all new writes land on the latest range).</li><li><b>Directory / lookup</b>: a table maps each key to a shard. Flexible, but the directory must be fast and reliable.</li><li><b>Geo / tenant</b>: shard by region or customer, which also helps data residency.</li></ul>
<h4>Choosing the shard key</h4><ul><li>The key you query by most (user_id, conversation_id, tenant_id).</li><li>High cardinality and even distribution.</li><li>Keep data that is read together on the same shard.</li></ul>
<h4>Hard parts</h4><ul><li><b>Hot keys</b>: a celebrity or viral item overloads one shard. Split the key, add a cache, or give it its own shard.</li><li><b>Cross-shard queries</b>: scatter-gather is slow; denormalise or keep a secondary index elsewhere.</li><li><b>Cross-shard transactions</b>: avoid, or use sagas or 2PC.</li><li><b>Resharding</b>: moving data online. Consistent hashing and many small virtual shards make it easier.</li></ul>`,
pit:['hash mod N with no plan for changing N.','Sharding by a timestamp, so every write hits the newest shard.','Sharding before trying caching, replicas and a bigger machine.'],
say:'“Shard by user_id with consistent hashing over virtual shards; hot users get extra caching.”',
links:[['What is database sharding? (AWS)','https://aws.amazon.com/what-is/database-sharding/'],['Shard (database architecture) (Wikipedia)','https://en.wikipedia.org/wiki/Shard_(database_architecture)']]},

{id:'consistent-hashing',cat:'Data',t:'Consistent hashing',sum:'Spreading keys over servers so that adding or removing a server moves only a few keys.',
def:'Consistent hashing places both servers and keys on a ring of hash values. Each key belongs to the next server clockwise. When a server joins or leaves, only the keys next to it move.',
ex:'A cache cluster grows from 4 to 5 nodes. With hash mod N, about 80% of keys move and the cache hit rate collapses. With consistent hashing, about 20% move.',
body:`<h4>How it works</h4><ol><li>Hash each server’s name onto a ring of values, say 0 to 2<sup>32</sup>.</li><li>Hash each key onto the same ring.</li><li>Walk clockwise from the key to the first server: that server owns it.</li><li>In code, keep the server positions in a sorted array and binary-search it.</li></ol>
<h4>Virtual nodes</h4><p>With few servers, the ring is uneven. Give each server 100–200 positions (virtual nodes) so load evens out. Stronger machines get more virtual nodes. When a server fails, its load spreads across many others instead of one neighbour.</p>
<h4>Replication on the ring</h4><p>Store each key on the next N distinct servers clockwise (Dynamo, Cassandra).</p>
<h4>Alternatives</h4><ul><li><b>Rendezvous (highest random weight) hashing</b>: score every server for a key and pick the highest. No ring needed.</li><li><b>Jump consistent hash</b>: tiny and fast, for numbered buckets.</li><li><b>Fixed slots</b>: Redis Cluster uses 16,384 hash slots assigned to nodes, and moves slots during resharding.</li></ul>`,
pit:['Using hash(key) mod N for a cluster that grows.','No virtual nodes, which leaves very uneven load.'],
say:'“Keys map to nodes by consistent hashing with virtual nodes, so adding a node moves about 1/N of the data.”',
links:[['Consistent hashing (Wikipedia)','https://en.wikipedia.org/wiki/Consistent_hashing'],['Rendezvous hashing (Wikipedia)','https://en.wikipedia.org/wiki/Rendezvous_hashing']]},

{id:'transactions',cat:'Data',t:'Transactions, ACID and isolation levels',sum:'How databases keep data correct when many users write at once.',
def:'A transaction groups operations so they succeed or fail together. <b>ACID</b>: Atomicity, Consistency, Isolation, Durability. <b>Isolation levels</b> decide how much concurrent transactions can see of each other.',
ex:'Two people book the last seat at the same moment. Without proper isolation, both read “1 seat left” and both succeed, so the show is overbooked.',
body:`<h4>ACID</h4><ul><li><b>Atomicity</b>: all or nothing (rolled back on error).</li><li><b>Consistency</b>: rules and constraints always hold.</li><li><b>Isolation</b>: concurrent transactions don’t corrupt each other.</li><li><b>Durability</b>: committed data survives crashes (write-ahead log).</li></ul>
<h4>Isolation levels and anomalies</h4><ul><li><b>Read committed</b>: no dirty reads. Default in PostgreSQL.</li><li><b>Repeatable read / snapshot</b>: a transaction sees one consistent snapshot (MVCC). Still allows write skew.</li><li><b>Serializable</b>: as if transactions ran one by one. Safest, with more aborts and retries.</li></ul>
<h4>Patterns for contention</h4><ul><li><b>Pessimistic locking</b>: SELECT … FOR UPDATE locks the row.</li><li><b>Optimistic locking</b>: a version column; update WHERE version = 5, and retry if no row changed.</li><li><b>Atomic updates</b>: UPDATE seats SET left = left − 1 WHERE id = 7 AND left &gt; 0.</li><li><b>Unique constraints</b> as a last line of defence against duplicates.</li></ul>
<h4>MVCC</h4><p>Multi-version concurrency control keeps several versions of a row, so readers don’t block writers.</p>`,
pit:['Read-then-write in application code without a lock or a conditional update.','Long transactions that hold locks during network calls.'],
say:'“Seat booking uses a conditional update in one transaction; a unique constraint on (show, seat) prevents double booking.”',
links:[['ACID (Wikipedia)','https://en.wikipedia.org/wiki/ACID'],['Transaction isolation (PostgreSQL docs)','https://www.postgresql.org/docs/current/transaction-iso.html']]},

{id:'dist-tx',cat:'Data',t:'Distributed transactions: 2PC, sagas and outbox',sum:'Keeping data correct when one action spans several services or databases.',
def:'When one business action touches several services, you can’t use a single database transaction. <b>Two-phase commit (2PC)</b> coordinates an atomic commit; <b>sagas</b> run local steps with compensating actions; the <b>outbox pattern</b> makes “write to the database and publish an event” reliable.',
ex:'Placing an order: reserve stock, charge the card, create a shipment. If charging fails, the saga runs “release stock” to undo the first step.',
body:`<h4>Two-phase commit</h4><ol><li>Prepare: the coordinator asks every participant to get ready and lock.</li><li>Commit: if all said yes, commit everywhere; otherwise abort.</li></ol><p>Atomic, but slow, and it blocks if the coordinator fails while participants hold locks. Rare across microservices.</p>
<h4>Saga</h4><ul><li>A sequence of local transactions; each step has a compensating action (refund, release, cancel).</li><li><b>Orchestrated</b>: a central workflow tells each service what to do (easier to follow).</li><li><b>Choreographed</b>: services react to each other’s events (looser, harder to trace).</li><li>Intermediate states are visible (“payment pending”), so design for them.</li></ul>
<h4>Transactional outbox</h4><p>Problem: you update the database and then publish to Kafka; if the publish fails, the two disagree. Fix: write the event to an outbox table in the <b>same</b> transaction, and a relay (or CDC) publishes it afterwards. Consumers must be idempotent, since events can arrive twice.</p>`,
pit:['Calling three services in a row with no plan for a failure halfway.','“Dual writes” to a database and a queue without an outbox.'],
say:'“Checkout is an orchestrated saga with compensations; events are published through a transactional outbox.”',
links:[['Saga pattern (microservices.io)','https://microservices.io/patterns/data/saga.html'],['Transactional outbox (microservices.io)','https://microservices.io/patterns/data/transactional-outbox.html']]},

{id:'storage-types',cat:'Data',t:'Block, file and object storage',sum:'Three ways to store bytes, and which system uses which.',
def:'<b>Block storage</b> gives raw disks to a machine. <b>File storage</b> gives a shared folder tree. <b>Object storage</b> stores whole files as objects addressed by key over HTTP.',
ex:'A database runs on block storage (an SSD volume). A team shares design files on file storage (NFS). User-uploaded photos live in object storage (S3), and the database keeps only their keys.',
body:`<h4>Block</h4><ul><li>Lowest latency, attached to one machine at a time.</li><li>Used for databases and VM disks.</li></ul>
<h4>File</h4><ul><li>Folders and file locks shared by many machines (NFS, SMB).</li><li>Used for shared content, legacy apps, home directories.</li></ul>
<h4>Object</h4><ul><li>Flat namespace of keys, accessed over HTTP; practically unlimited and cheap.</li><li>Very durable, since copies are spread across zones; objects are written whole, not edited in place.</li><li>Used for images, video, backups, logs, data lakes. Large uploads use multipart upload, and clients can upload directly with pre-signed URLs.</li></ul>
<h4>Distributed file systems</h4><p>HDFS and GFS split huge files into large chunks (64–128 MB) replicated on several nodes, with a metadata server tracking where chunks live. Built for big sequential reads in data processing.</p>`,
pit:['Storing images as BLOBs in the main database.','Routing large uploads through your app servers instead of pre-signed URLs straight to object storage.'],
say:'“Media goes straight from the client to object storage with pre-signed URLs; the database stores keys and metadata.”',
links:[['What is object storage? (AWS)','https://aws.amazon.com/what-is/object-storage/'],['HDFS architecture (Apache Hadoop)','https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html']]},

{id:'search',cat:'Data',t:'Search engines and inverted indexes',sum:'How full-text search works, and how to keep a search index in sync.',
def:'A search engine builds an <b>inverted index</b>: for every word, a list of the documents that contain it. Queries combine these lists and rank the results by relevance.',
ex:'Searching “wireless earbuds” on a shopping site finds products containing both words, ranks them by text relevance plus sales and rating, and applies filters such as price under ₹2,000.',
body:`<h4>Indexing pipeline</h4><ol><li>Tokenise text into words, lowercase it, remove stop words.</li><li>Stem or lemmatise (“running” → “run”), add synonyms.</li><li>Store posting lists: word → document IDs, positions and frequencies.</li></ol>
<h4>Ranking</h4><ul><li>Text relevance: BM25 (an evolution of TF-IDF).</li><li>Business signals: popularity, freshness, personalisation.</li><li>Increasingly combined with vector (semantic) search.</li></ul>
<h4>Scaling</h4><ul><li>The index is split into shards and each shard has replicas. A query goes to all shards and the results are merged (scatter-gather).</li><li>Near real-time: new documents become searchable within about a second.</li></ul>
<h4>Keeping it in sync</h4><p>The database stays the source of truth. Changes flow to the search index through events or CDC, with a periodic full rebuild to fix drift.</p>
<h4>Typeahead</h4><p>Autocomplete uses prefix structures (tries or edge n-grams) with precomputed top suggestions per prefix, cached aggressively.</p>`,
pit:['Using the search index as the primary database.','SQL LIKE queries for full-text search at scale.'],
say:'“Postgres is the source of truth; CDC streams changes into Elasticsearch for full-text search with filters.”',
links:[['Inverted index (Wikipedia)','https://en.wikipedia.org/wiki/Inverted_index'],['What is Elasticsearch? (Elastic)','https://www.elastic.co/what-is/elasticsearch']]},

{id:'geo',cat:'Data',t:'Geospatial indexing: geohash, quadtree, S2 and H3',sum:'Finding “what’s near me” quickly.',
def:'Geospatial indexes divide the map into cells so that “find drivers within 2 km” becomes a lookup of a few nearby cells instead of a scan of every location.',
ex:'A ride app stores each driver’s geohash cell, updated every 4 seconds. To match a rider, it checks the rider’s cell and the 8 neighbouring cells and ranks the drivers found by ETA.',
body:`<h4>Geohash</h4><ul><li>Encodes latitude and longitude as a string; a longer string means a smaller cell (6 characters ≈ 1.2 km × 0.6 km).</li><li>Nearby places usually share a prefix, so prefix searches work in ordinary databases and Redis.</li><li>Check neighbouring cells too, because a nearby point can fall across a cell border.</li></ul>
<h4>Quadtree</h4><p>Splits the map into four squares recursively, more finely where there are many points (dense cities). Good for in-memory indexes of moving objects.</p>
<h4>S2 and H3</h4><p>Google’s S2 maps the sphere onto cells on a cube; Uber’s H3 uses hexagons, which have uniform neighbour distances. Both are used for matching, pricing zones and heatmaps.</p>
<h4>Moving objects at scale</h4><ul><li>Location updates are very write-heavy: keep current positions in memory (Redis GEO or an in-memory grid), not a disk database.</li><li>Shard by city or region.</li><li>Write the location history to a stream for analytics.</li></ul>`,
pit:['Scanning all drivers and computing distances.','Storing every location ping in the main relational database.'],
say:'“Driver positions live in an in-memory geo index sharded by city; we search the rider’s cell plus its neighbours.”',
links:[['Geohash (Wikipedia)','https://en.wikipedia.org/wiki/Geohash'],['H3: Uber’s hexagonal hierarchical spatial index (Uber blog)','https://www.uber.com/blog/h3/']]},

{id:'timeseries',cat:'Data',t:'Time-series data',sum:'Storing metrics, sensor readings and prices, where data arrives in time order.',
def:'Time-series data is a sequence of measurements stamped with time. Time-series databases are built for very high write rates, compression, and queries over time ranges.',
ex:'A fleet of 100,000 delivery bikes sends GPS and battery readings every 10 seconds: 10,000 writes per second, queried as “average battery per hour, last 7 days”.',
body:`<h4>What makes it different</h4><ul><li>Mostly appends; old data is rarely updated.</li><li>Queries are time ranges and aggregations (avg, max, percentiles per minute).</li><li>Recent data is hot; old data is cold.</li></ul>
<h4>Techniques</h4><ul><li><b>Partition by time</b> (one chunk per day) plus by series or device.</li><li><b>Compression</b>: delta-of-delta timestamps and XOR-encoded floats shrink data 10× or more.</li><li><b>Downsampling and rollups</b>: keep 10-second data for a week and 1-hour averages for years.</li><li><b>Retention policies</b> delete old raw data automatically.</li></ul>
<h4>Tools</h4><p>Prometheus for metrics, InfluxDB, TimescaleDB (a PostgreSQL extension), and wide-column stores for very large scale.</p>`,
pit:['High-cardinality labels (a user ID on every metric) that explode the number of series.','Storing raw data forever.'],
say:'“Readings go to Kafka and then a time-series store, with 1-minute rollups and 30-day raw retention.”',
links:[['Time series database (Wikipedia)','https://en.wikipedia.org/wiki/Time_series_database'],['Prometheus overview','https://prometheus.io/docs/introduction/overview/']]},

{id:'modeling',cat:'Data',t:'Data modelling and denormalisation',sum:'Designing tables around queries, and when to duplicate data on purpose.',
def:'Data modelling decides how data is structured and stored. <b>Normalisation</b> stores each fact once. <b>Denormalisation</b> copies data where it’s read, trading write work and storage for fast reads.',
ex:'A post shows its author’s name. Normalised: join posts with users on every read. Denormalised: store author_name inside the post, and update it if the user renames, which is rare.',
body:`<h4>Start from access patterns</h4><ol><li>List the screens and API calls.</li><li>Write down each query: filter, sort, size, how often.</li><li>Design keys and indexes so each hot query hits one partition and one index.</li></ol>
<h4>When to denormalise</h4><ul><li>Read-heavy data read far more often than it changes.</li><li>NoSQL stores without joins.</li><li>Precomputed aggregates: like_count stored on the post instead of COUNT(*).</li><li>Materialised views and feeds built ahead of time.</li></ul>
<h4>Costs</h4><ul><li>Several copies to update, possibly inconsistent for a short time.</li><li>Update copies asynchronously with events, and accept brief staleness where it’s harmless.</li></ul>
<h4>Common schemas in interviews</h4><p>users, posts (post_id, author_id, created_at), follows (follower_id, followee_id), and a feed table keyed by user_id with post IDs sorted by time.</p>`,
pit:['Designing the schema before knowing the queries.','Denormalising data that changes constantly.'],
say:'“Tables are shaped around the top three queries; counts are denormalised and updated asynchronously.”',
links:[['Denormalization (Wikipedia)','https://en.wikipedia.org/wiki/Denormalization'],['Data modeling for NoSQL (AWS DynamoDB docs)','https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-general-nosql-design.html']]}
]);
window.HLD_TOPICS=(window.HLD_TOPICS||[]).concat([
{id:'caching',cat:'Caching',t:'Caching strategies',sum:'Where to cache, how to write through a cache, and how to keep it correct.',
def:'A cache keeps copies of data in a faster place (memory, the edge, the browser) so repeated reads don’t hit slower systems.',
ex:'A product page is read 10,000 times a minute but its price changes twice a day. Caching it for 60 seconds removes about 99.9% of database reads.',
body:`<h4>Where caches live</h4><p>Browser → CDN → API gateway → application (in-process) → distributed cache (Redis) → database buffer pool. Cache as close to the user as correctness allows.</p>
<h4>Read and write patterns</h4><ul><li><b>Cache-aside</b> (lazy loading): app reads the cache; on a miss, reads the database and fills the cache. Most common.</li><li><b>Read-through</b>: the cache itself loads from the database on a miss.</li><li><b>Write-through</b>: write to cache and database together. Always fresh, slower writes.</li><li><b>Write-back (write-behind)</b>: write to cache now, database later. Fast, but risks losing data.</li><li><b>Write-around</b>: write only to the database; the cache fills on later reads.</li></ul>
<h4>Invalidation</h4><ul><li>TTL on every key, as a safety net.</li><li>On update: write the database, then <b>delete</b> the cache key (rather than setting it, which can race).</li><li>Event-driven invalidation via CDC for many caches.</li></ul>
<h4>Eviction policies</h4><p>LRU (least recently used), LFU (least frequently used), and TTL-based expiry. Redis offers allkeys-lru, allkeys-lfu, volatile-ttl and others.</p>
<h4>Measuring</h4><p>Track hit rate, memory use and eviction rate. A 90% hit rate means the database sees 10% of reads; going to 99% cuts that load by another 10×.</p>`,
pit:['Caching without TTLs.','Updating the cache before the database commits.','Caching per-user data under shared keys.'],
say:'“Cache-aside in Redis with 5-minute TTLs; on writes we commit to the database, then delete the key.”',
links:[['What is caching? (AWS)','https://aws.amazon.com/caching/'],['Caching patterns (Redis docs)','https://redis.io/solutions/caching/']]},

{id:'redis',cat:'Caching',t:'Redis in depth',sum:'Data structures, persistence, replication, clustering and eviction inside Redis.',
def:'Redis is an in-memory data store that serves most commands in well under a millisecond. It’s used as a cache, a counter store, a rate limiter, a leaderboard, a lock service and a lightweight message broker.',
ex:'A gaming app keeps a live leaderboard in a Redis sorted set: ZINCRBY adds points, and ZREVRANGE fetches the top 100 in about a millisecond for millions of players.',
body:`<h4>1. Data structures (why Redis is more than a cache)</h4><ul><li><b>Strings</b>: values and counters (INCR is atomic). Sessions, cached JSON, rate-limit counters.</li><li><b>Hashes</b>: field → value maps, like a small object (a user profile).</li><li><b>Lists</b>: push and pop at both ends; simple queues and recent items.</li><li><b>Sets</b>: unique members; tags, “who liked this”.</li><li><b>Sorted sets</b>: members ordered by score; leaderboards, time-ordered feeds, sliding-window rate limits.</li><li><b>Streams</b>: append-only logs with consumer groups, a mini-Kafka.</li><li><b>Others</b>: bitmaps (daily active flags), HyperLogLog (approximate unique counts), geo (nearby search), pub/sub.</li></ul>
<h4>2. Persistence (durability options)</h4><ul><li><b>RDB snapshots</b>: point-in-time dumps every few minutes. Compact and fast to restart, but you lose writes since the last snapshot.</li><li><b>AOF (append-only file)</b>: logs every write; fsync every second loses at most about a second of data. Periodically rewritten to stay small.</li><li>Both together is common; or none, for a pure cache.</li></ul>
<h4>3. Scaling and high availability</h4><ul><li><b>Replication</b>: a primary streams changes to replicas (asynchronously).</li><li><b>Sentinel</b>: watches primaries and promotes a replica on failure.</li><li><b>Redis Cluster</b>: shards data across 16,384 hash slots spread over several primaries, each with replicas. Multi-key operations must stay in one slot (use hash tags like {user42}).</li></ul>
<h4>Execution model</h4><p>Commands run on a single main thread, so each command is atomic and there are no locks. That means one slow command (KEYS *, a huge sorted-set range) blocks everyone. Lua scripts and MULTI/EXEC run several steps atomically.</p>
<h4>Memory and eviction</h4><p>Set maxmemory and a policy (allkeys-lru, allkeys-lfu, volatile-ttl). Watch for big keys and hot keys.</p>`,
pit:['Treating Redis as the only copy of important data with no persistence.','Running KEYS * in production.','One giant hot key that pins one cluster node.'],
say:'“Redis Cluster for the cache and leaderboard: sorted sets for ranking, AOF every second, and replicas with automatic failover.”',
links:[['Redis data types (Redis docs)','https://redis.io/docs/latest/develop/data-types/'],['Redis persistence (Redis docs)','https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/']]},

{id:'cache-problems',cat:'Caching',t:'Cache stampede, penetration, avalanche and hot keys',sum:'The four classic ways caches fail under load, and the fixes.',
def:'Caches remove database load, so when a cache stops absorbing reads, all that load lands on the database at once. Four classic failure patterns cause this.',
ex:'A celebrity’s profile is cached with a 60-second TTL. At expiry, 20,000 requests miss at the same instant and all query the database, which falls over.',
body:`<h4>Cache stampede (thundering herd)</h4><p>A hot key expires and many requests rebuild it at once. Fixes: let one request rebuild while others wait or serve stale data (a lock or request coalescing); refresh hot keys early in the background; add random jitter to TTLs.</p>
<h4>Cache penetration</h4><p>Requests for keys that don’t exist (often attacks) always miss and hit the database. Fixes: cache the “not found” result briefly; put a Bloom filter in front to reject keys that certainly don’t exist; validate inputs.</p>
<h4>Cache avalanche</h4><p>Many keys expire together, or the cache cluster restarts, and the database is flooded. Fixes: jittered TTLs, warming the cache before traffic arrives, replicated cache nodes, and rate-limiting or circuit-breaking database access.</p>
<h4>Hot keys</h4><p>One key gets a huge share of traffic and overloads one cache node. Fixes: a small local in-process cache in front of Redis; copy the key to several nodes (key#1…key#10) and read one at random; serve from the CDN.</p>
<h4>Big keys</h4><p>A multi-megabyte value or a huge collection is slow to read and move, and blocks Redis. Split it into smaller keys.</p>`,
pit:['Identical TTLs for everything.','No protection for missing-key lookups.'],
say:'“Hot keys get request coalescing and early refresh; TTLs are jittered; a Bloom filter blocks lookups for codes that don’t exist.”',
links:[['Thundering herd problem (Wikipedia)','https://en.wikipedia.org/wiki/Thundering_herd_problem'],['Cache stampede (Wikipedia)','https://en.wikipedia.org/wiki/Cache_stampede']]},

{id:'queues-pubsub',cat:'Messaging',t:'Message queues vs pub/sub',sum:'One consumer per message, or every subscriber gets a copy.',
def:'A <b>message queue</b> delivers each message to one consumer, which spreads work. <b>Publish/subscribe</b> delivers each message to every subscribing group, which spreads news.',
ex:'“Resize this photo” goes in a queue; whichever worker is free does it. “Order placed” is published to a topic; the email, inventory and analytics services each get their own copy.',
body:`<h4>Why asynchronous messaging</h4><ul><li>Decouples services: the sender doesn’t wait or even know who consumes.</li><li>Absorbs spikes: messages wait instead of overloading consumers.</li><li>Retries and dead-letter queues make failures recoverable.</li></ul>
<h4>Work queues</h4><ul><li>Competing consumers, each message processed once (at least once in practice).</li><li>Acknowledgements: if a worker dies before acking, the message is delivered again after a visibility timeout.</li><li>Tools: SQS, RabbitMQ, Redis lists or streams.</li></ul>
<h4>Pub/sub</h4><ul><li>Topics with many independent subscriber groups.</li><li>Each group can be a work queue internally (Kafka consumer groups, SNS → SQS fan-out).</li></ul>
<h4>Ordering and duplicates</h4><ul><li>Strict ordering usually holds only within a partition or message group, so choose the key carefully (order_id).</li><li>Expect duplicates and make handlers idempotent.</li></ul>
<h4>Dead-letter queue (DLQ)</h4><p>After N failed attempts, a message moves to the DLQ for inspection, so one bad message doesn’t block the rest.</p>`,
pit:['Putting work that the user is waiting for behind a queue.','No DLQ: one bad message retries forever.'],
say:'“Order events go to a topic; each downstream service has its own queue with retries and a DLQ.”',
links:[['What is a message queue? (AWS)','https://aws.amazon.com/message-queue/'],['What is pub/sub messaging? (AWS)','https://aws.amazon.com/what-is/pub-sub-messaging/']]},

{id:'kafka',cat:'Messaging',t:'Kafka in depth',sum:'Topics, partitions, offsets, consumer groups, retention and replication.',
def:'Apache Kafka is a distributed, append-only log. Producers append events to topics; consumers read them at their own pace and can replay history. It handles millions of events per second.',
ex:'A ride app publishes every trip event to a “trips” topic. Billing, driver payouts, fraud detection and the data warehouse each read the same events independently.',
body:`<h4>Core concepts</h4><ul><li><b>Topic</b>: a named stream of events.</li><li><b>Partition</b>: a topic is split into partitions, each an ordered log on a broker. Events with the same key always go to the same partition, so they stay in order.</li><li><b>Offset</b>: an event’s position in a partition. Consumers track their own offsets, which makes replay possible.</li><li><b>Consumer group</b>: consumers sharing a group split the partitions between them. Each partition goes to at most one consumer in a group, so the partition count limits parallelism.</li><li><b>Retention</b>: events are kept for a time (say 7 days) or forever with log compaction (latest value per key).</li></ul>
<h4>Durability</h4><ul><li>Each partition has a leader and follower replicas on other brokers.</li><li>acks=all with min.insync.replicas=2 means a write survives one broker failure.</li><li>Cluster metadata uses KRaft (Kafka’s built-in Raft) in modern versions instead of ZooKeeper.</li></ul>
<h4>Delivery guarantees</h4><ul><li>Default is at least once: commit offsets after processing, and make handlers idempotent.</li><li>Idempotent producers and transactions give exactly-once within Kafka pipelines.</li></ul>
<h4>Why it’s fast</h4><p>Sequential disk writes, batching, compression, and zero-copy transfer from disk to network.</p>
<h4>Operating it</h4><p>Watch consumer lag. Choose enough partitions up front, since increasing them reshuffles key-to-partition mapping.</p>`,
pit:['Too few partitions to scale consumers later.','Hot partitions from a skewed key.','Using Kafka for a few messages a second where a simple queue would do.'],
say:'“Events are keyed by trip_id for ordering; 64 partitions let us scale to 64 consumers per group; acks=all with replication factor 3.”',
links:[['Introduction to Kafka (Apache)','https://kafka.apache.org/intro'],['Kafka documentation: design (Apache)','https://kafka.apache.org/documentation/#design']]},

{id:'delivery',cat:'Messaging',t:'Delivery semantics and idempotency',sum:'At-most-once, at-least-once, exactly-once, and why idempotency is the real answer.',
def:'Delivery semantics describe how many times a message or request may be processed when failures and retries happen. <b>Idempotency</b> means processing it twice has the same effect as once.',
ex:'A payment request times out and the app retries. Without idempotency, the customer is charged twice. With an idempotency key, the second request returns the first result.',
body:`<h4>The three semantics</h4><ul><li><b>At most once</b>: never retried. Messages can be lost. Acceptable for metrics.</li><li><b>At least once</b>: retried until acknowledged. Messages can be duplicated. The usual default.</li><li><b>Exactly once</b>: hard in general. Achieved in practice as at least once plus idempotent processing (or transactional pipelines inside one system).</li></ul>
<h4>Making operations idempotent</h4><ul><li><b>Idempotency key</b>: the client sends a unique key; the server stores key → result and returns the stored result on repeats.</li><li><b>Natural idempotency</b>: “set status = shipped” is safe to repeat; “add ₹100” isn’t.</li><li><b>Deduplication table</b> of processed message IDs, with a TTL.</li><li><b>Conditional writes</b>: update only if version = N.</li></ul>
<h4>Retries done right</h4><p>Exponential backoff with jitter, a cap on attempts, and retries only for operations that are idempotent.</p>`,
pit:['Retrying payment calls without idempotency keys.','Assuming a queue delivers exactly once.'],
say:'“Every create and payment call carries an idempotency key; consumers keep a processed-ID table, so at-least-once delivery is safe.”',
links:[['Idempotent requests (Stripe API docs)','https://docs.stripe.com/api/idempotent_requests'],['Idempotence (Wikipedia)','https://en.wikipedia.org/wiki/Idempotence']]},

{id:'event-sourcing',cat:'Messaging',t:'Event sourcing and CQRS',sum:'Store what happened, and build separate read models for fast queries.',
def:'<b>Event sourcing</b> stores every change as an immutable event and derives current state by replaying them. <b>CQRS</b> (command query responsibility segregation) separates the write model from one or more read models built for queries.',
ex:'A bank account stores events like Deposited ₹500 and Withdrew ₹200. The balance is computed from the events, and a separate read model keeps the current balance for fast display.',
body:`<h4>Event sourcing</h4><ul><li>A complete audit trail: you can rebuild state at any point in time.</li><li>Snapshots avoid replaying millions of events.</li><li>Events are part of your public contract, so versioning them is hard; queries need projections.</li></ul>
<h4>CQRS</h4><ul><li>Commands validate and write; events update read models (search index, cache, denormalised tables).</li><li>Each side scales and is optimised separately.</li><li>Read models are eventually consistent, so the UI must handle a short delay.</li></ul>
<h4>Where it fits</h4><p>Ledgers, order workflows, audit-heavy domains, collaborative editing history. Overkill for simple CRUD apps.</p>`,
pit:['Using event sourcing for a simple CRUD app.','Forgetting that read models lag behind writes.'],
say:'“The ledger is event-sourced for auditability; CQRS read models serve balances and statements.”',
links:[['Event sourcing (Martin Fowler)','https://martinfowler.com/eaaDev/EventSourcing.html'],['CQRS (Martin Fowler)','https://martinfowler.com/bliki/CQRS.html']]},

{id:'cdc',cat:'Messaging',t:'Change data capture (CDC)',sum:'Turning database changes into an event stream.',
def:'Change data capture reads a database’s internal change log (the write-ahead log or binlog) and publishes every insert, update and delete as an event.',
ex:'Every change to the products table in MySQL is captured by Debezium, sent to Kafka, and used to update Elasticsearch and invalidate Redis, with no extra code in the product service.',
body:`<h4>How it works</h4><ul><li>A connector reads the database log in commit order (PostgreSQL logical replication, MySQL binlog).</li><li>Each change becomes an event with before and after values.</li><li>Events go to a stream such as Kafka; consumers update caches, search indexes, warehouses and other services.</li></ul>
<h4>Why it’s useful</h4><ul><li>No dual-write bugs: the database commit is the single source of truth.</li><li>Reliable way to implement the outbox pattern.</li><li>Keeps derived stores in sync with little application code.</li></ul>
<h4>Caveats</h4><p>Events reflect table schemas (internal details leak out unless you use an outbox table); schema changes need care; consumers see eventual consistency.</p>`,
pit:['Exposing raw internal tables as a public event contract.','Not monitoring connector lag.'],
say:'“Search and cache stay in sync through CDC from the primary database into Kafka.”',
links:[['Change data capture (Wikipedia)','https://en.wikipedia.org/wiki/Change_data_capture'],['Debezium architecture (Debezium docs)','https://debezium.io/documentation/reference/stable/architecture.html']]},

{id:'consensus',cat:'Distributed algorithms',t:'Consensus: Raft and Paxos',sum:'How a group of machines agrees on one value or one log, even when some fail.',
def:'Consensus algorithms let a cluster of nodes agree on a sequence of decisions, so it behaves like one reliable machine as long as a majority is alive. Raft is the most widely taught; Paxos is the classic.',
ex:'etcd, the store behind Kubernetes, runs Raft on 3 or 5 nodes. If one or two nodes fail (in a 5-node cluster), it keeps working and never returns conflicting answers.',
body:`<h4>Raft in four steps</h4><ol><li><b>Leader election</b>: nodes start as followers. If a follower hears nothing from a leader for a random timeout, it becomes a candidate and asks for votes. A majority of votes makes it leader for that <b>term</b>.</li><li><b>Log replication</b>: clients send commands to the leader, which appends them to its log and sends them to followers.</li><li><b>Commit</b>: once a majority has stored an entry, it’s committed and applied to the state machine.</li><li><b>Safety</b>: a candidate can only win if its log is at least as up to date as a majority, so committed entries are never lost.</li></ol>
<h4>Quorum maths</h4><p>A cluster of 2f + 1 nodes tolerates f failures: 3 nodes survive 1 failure, 5 survive 2. Even sizes add cost without adding tolerance.</p>
<h4>Where it’s used</h4><p>Coordination stores (etcd, ZooKeeper with ZAB, Consul), Kafka’s KRaft metadata, distributed SQL databases (CockroachDB, TiDB, Spanner uses Paxos).</p>
<h4>Costs</h4><p>Every write waits for a majority round trip, and running nodes far apart adds latency. Use consensus for metadata and critical state, not bulk data.</p>`,
pit:['Even-sized clusters.','Putting high-volume data through a consensus store.'],
say:'“Leader election and configuration live in etcd (Raft, 3 nodes across zones); data traffic doesn’t go through it.”',
links:[['The Raft consensus algorithm (raft.github.io)','https://raft.github.io/'],['Paxos (Wikipedia)','https://en.wikipedia.org/wiki/Paxos_(computer_science)']]},

{id:'leader-election',cat:'Distributed algorithms',t:'Leader election and fencing',sum:'Picking exactly one node to do a job, and stopping an old leader from causing damage.',
def:'Leader election chooses one node among many to coordinate work (run a scheduler, own a shard, accept writes). Fencing makes sure a node that wrongly thinks it’s still the leader can’t corrupt data.',
ex:'Three scheduler instances run for high availability, but only one should trigger the nightly billing job. They elect a leader through a lease in etcd; the others stand by.',
body:`<h4>Common approaches</h4><ul><li><b>Lease in a consensus store</b> (etcd, ZooKeeper, Consul): the leader holds a key with a TTL and renews it; if it stops renewing, another node takes over.</li><li><b>Built into the system</b>: Raft elects leaders itself; databases elect a new primary on failover.</li><li><b>Database row lock</b>: a simple option for small systems.</li></ul>
<h4>The split-brain problem</h4><p>A leader pauses (garbage collection, network) long enough for its lease to expire; a new leader is elected; the old one wakes up and keeps writing. Now there are two leaders.</p>
<h4>Fencing tokens</h4><p>Each new lease comes with a higher number. Storage rejects writes carrying a token lower than the highest it has seen, so the stale leader’s writes are refused.</p>`,
pit:['Relying on timeouts alone, with no fencing.','Electing leaders with an unreliable mechanism (a cache without persistence).'],
say:'“The scheduler elects a leader via an etcd lease; writes carry a fencing token so a stale leader can’t double-run jobs.”',
links:[['Leader election (Wikipedia)','https://en.wikipedia.org/wiki/Leader_election'],['How to do distributed locking (Martin Kleppmann)','https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html']]},

{id:'gossip',cat:'Distributed algorithms',t:'Gossip protocols',sum:'Spreading information through a cluster like a rumour.',
def:'In a gossip protocol, each node periodically shares what it knows with a few random peers. Information spreads exponentially, reaching all N nodes in about log N rounds, with no central coordinator.',
ex:'In a 1,000-node Cassandra cluster, each node gossips with up to 3 others every second about who is alive and which data ranges they own. News of a failed node reaches everyone within seconds.',
body:`<h4>How it works</h4><ol><li>Every T seconds, a node picks one or a few random peers.</li><li>They exchange state: membership lists, heartbeat counters, versions.</li><li>Each keeps the newest version of every entry.</li></ol>
<h4>Uses</h4><ul><li><b>Membership and failure detection</b>: nodes gossip heartbeat counters; if a node’s counter stops increasing for a while, it’s suspected dead (SWIM protocol, phi-accrual detectors).</li><li><b>Spreading cluster metadata</b>: token ring ownership in Cassandra, cluster state in Consul (via Serf).</li><li><b>Anti-entropy</b>: replicas compare data summaries and repair differences.</li></ul>
<h4>Properties</h4><ul><li>Scalable and fault-tolerant: no single point of failure, and the load per node is constant.</li><li>Eventually consistent: different nodes may briefly disagree.</li><li>Bandwidth grows with state size, so only gossip small summaries.</li></ul>`,
pit:['Using gossip where strong agreement is needed (use consensus instead).','Gossiping large payloads.'],
say:'“Nodes discover each other and detect failures by gossip (SWIM), so there’s no central registry to fail.”',
links:[['Gossip protocol (Wikipedia)','https://en.wikipedia.org/wiki/Gossip_protocol'],['SWIM protocol paper (Cornell)','https://www.cs.cornell.edu/projects/Quicksilver/public_pdfs/SWIM.pdf']]},

{id:'clocks',cat:'Distributed algorithms',t:'Time and ordering: clocks, Lamport and vector clocks',sum:'Why wall clocks can’t order events across machines, and what to use instead.',
def:'Machines’ clocks drift apart, so timestamps can’t reliably say which of two events on different machines happened first. <b>Logical clocks</b> track order through counters instead of time.',
ex:'Two users edit the same document on different servers whose clocks differ by 200 ms. Last-write-wins by timestamp keeps the wrong edit; a vector clock shows that the edits were concurrent, so they must be merged.',
body:`<h4>Physical clocks</h4><ul><li>NTP keeps clocks within milliseconds, but they can jump backwards or drift.</li><li>Never use wall-clock time alone to order critical events across machines.</li><li>Google Spanner uses TrueTime (GPS and atomic clocks with error bounds) and waits out the uncertainty to order transactions globally.</li></ul>
<h4>Lamport timestamps</h4><p>Each node keeps a counter, increments it on every event, and on receiving a message sets its counter to max(own, received) + 1. If A caused B, A’s timestamp is smaller, but the reverse doesn’t hold, so concurrent events can’t be detected.</p>
<h4>Vector clocks</h4><p>Each node keeps a counter per node. Comparing two vectors tells you whether one event happened before the other, or whether they’re concurrent (a conflict). Used by Dynamo-style stores and some collaborative systems.</p>
<h4>Hybrid logical clocks (HLC)</h4><p>Combine physical time with a logical counter: close to real time, yet consistent with causality. Used by CockroachDB.</p>
<h4>Practical tip</h4><p>For ordering within one entity (a chat), use a sequence number from the entity’s owner (one shard or leader) instead of timestamps.</p>`,
pit:['Ordering chat messages by client timestamps.','Last-write-wins across regions with drifting clocks.'],
say:'“Messages are ordered by a per-conversation sequence number from its owning shard, not by device clocks.”',
links:[['Lamport timestamp (Wikipedia)','https://en.wikipedia.org/wiki/Lamport_timestamp'],['Vector clock (Wikipedia)','https://en.wikipedia.org/wiki/Vector_clock']]},

{id:'quorum',cat:'Distributed algorithms',t:'Quorums, hinted handoff, read repair and anti-entropy',sum:'How leaderless databases stay available and converge.',
def:'In leaderless replication, each item is stored on N replicas. A write succeeds after W acknowledgements and a read queries R replicas. Repair mechanisms bring lagging replicas up to date.',
ex:'Cassandra with N = 3, W = 2, R = 2: a write survives one node being down, and every read overlaps at least one node that has the latest write.',
body:`<h4>Choosing N, W, R</h4><ul><li><b>R + W &gt; N</b>: reads overlap the latest write (stronger reads).</li><li>W = 1: fastest writes, weakest durability. R = 1: fastest reads, possibly stale.</li><li>Common setting: N = 3, W = 2, R = 2 (often called QUORUM).</li></ul>
<h4>Sloppy quorum and hinted handoff</h4><p>If a replica is down, another node temporarily accepts the write with a “hint” and hands it over when the replica returns. Writes stay available during failures, at the cost of weaker guarantees.</p>
<h4>Read repair</h4><p>When a read sees replicas disagree, it returns the newest value and writes it back to the stale replicas.</p>
<h4>Anti-entropy with Merkle trees</h4><p>Replicas periodically compare Merkle trees (hashes of data ranges) to find and copy only the parts that differ.</p>
<h4>Conflict handling</h4><p>Concurrent writes are resolved by last-write-wins timestamps, version vectors or CRDTs.</p>`,
pit:['Assuming QUORUM reads are linearizable: they aren’t always, because of sloppy quorums and concurrent writes.','W = 1 for important data.'],
say:'“N = 3 with QUORUM reads and writes, hinted handoff during outages, and Merkle-tree repair in the background.”',
links:[['Quorum (distributed computing) (Wikipedia)','https://en.wikipedia.org/wiki/Quorum_(distributed_computing)'],['Dynamo: Amazon’s highly available key-value store (paper)','https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf']]},

{id:'bloom',cat:'Distributed algorithms',t:'Bloom filters',sum:'A tiny structure that says “definitely not here” or “probably here”.',
def:'A Bloom filter is a compact bit array that tests whether an item is in a set. It can return false positives (“maybe yes” when the answer is no) but never false negatives.',
ex:'A web crawler must skip URLs it has already seen, out of billions. A Bloom filter of about 1.2 GB can track 1 billion URLs with a 1% false-positive rate, far less memory than storing every URL.',
body:`<h4>How it works</h4><ol><li>Start with m bits, all 0, and k hash functions.</li><li>To add an item, hash it k times and set those k bits to 1.</li><li>To check an item, hash it k times: if any bit is 0, it’s <b>definitely not</b> in the set; if all are 1, it’s <b>probably</b> in it.</li></ol>
<h4>Sizing</h4><p>For n items and false-positive rate p: about 9.6 bits per item gives 1%, and about 14.4 bits per item gives 0.1%. The best k is around (m/n) × ln 2, usually 7–10 hashes.</p>
<h4>Where it’s used</h4><ul><li>LSM-tree databases (Cassandra, RocksDB) skip disk files that can’t contain a key.</li><li>Caches block lookups for keys that don’t exist (cache penetration).</li><li>Crawlers deduplicate URLs; “username taken?” pre-checks; malicious URL lists in browsers.</li></ul>
<h4>Limits and variants</h4><p>You can’t delete items from a standard Bloom filter (counting Bloom filters and cuckoo filters can). It can’t list its contents.</p>`,
pit:['Using it where a false positive is harmful without a real check afterwards.','Letting it fill far beyond its planned size, which makes the false-positive rate climb.'],
say:'“A Bloom filter in front of the database rejects short codes that don’t exist, so cache misses for random codes never reach storage.”',
links:[['Bloom filter (Wikipedia)','https://en.wikipedia.org/wiki/Bloom_filter'],['Cuckoo filter (Wikipedia)','https://en.wikipedia.org/wiki/Cuckoo_filter']]},

{id:'hyperloglog',cat:'Distributed algorithms',t:'HyperLogLog: counting unique items',sum:'Count billions of distinct users with about 12 KB of memory.',
def:'HyperLogLog estimates the number of distinct items in a stream using a tiny, fixed amount of memory, with a standard error of about 0.8% in Redis’s version.',
ex:'“How many unique visitors did this video get today?” Storing every user ID takes gigabytes; a HyperLogLog per video per day takes 12 KB and is accurate to about 1%.',
body:`<h4>The idea</h4><p>Hash each item. In random hashes, a run of k leading zeros happens about once in 2<sup>k</sup> items, so the longest run you’ve seen hints at how many distinct items there were. HyperLogLog splits items into many buckets, tracks the longest run in each, and combines them with a harmonic mean to reduce error.</p>
<h4>Properties</h4><ul><li>Fixed memory regardless of how many items.</li><li><b>Mergeable</b>: combine hourly sketches into a daily one, or per-server sketches into a global one.</li><li>Approximate, so it’s not for billing.</li></ul>
<h4>Using it</h4><p>Redis: PFADD key user42 and PFCOUNT key. Many analytics databases offer APPROX_COUNT_DISTINCT.</p>`,
pit:['Using it where exact counts are needed.'],
say:'“Unique viewers per video per day are HyperLogLog sketches in Redis, merged for weekly totals.”',
links:[['HyperLogLog (Wikipedia)','https://en.wikipedia.org/wiki/HyperLogLog'],['HyperLogLog (Redis docs)','https://redis.io/docs/latest/develop/data-types/probabilistic/hyperloglogs/']]},

{id:'count-min',cat:'Distributed algorithms',t:'Count-min sketch and heavy hitters',sum:'Approximate frequencies for top-K problems in fixed memory.',
def:'A count-min sketch estimates how often each item appears in a stream, using a small grid of counters. It can overestimate, but never underestimates.',
ex:'Find the top 10 trending hashtags in the last hour from 100,000 tweets per second without storing a counter for every hashtag ever seen.',
body:`<h4>How it works</h4><ol><li>Keep d rows of w counters, with one hash function per row.</li><li>To add an item, increment one counter in each row.</li><li>To estimate a count, take the minimum of the item’s d counters (collisions only ever add).</li></ol>
<h4>Top-K / heavy hitters</h4><p>Combine the sketch with a small min-heap of the current top K items: after each update, if the item’s estimate beats the heap’s smallest, swap it in. For “trending”, keep one sketch per time window and compare windows.</p>
<h4>Accuracy</h4><p>Width controls the error size, depth controls how likely you are to stay within it. A few hundred KB handles very large streams.</p>`,
pit:['Using it for exact billing counts.','Forgetting time windows, so last month’s hits stay “trending”.'],
say:'“Stream processors keep a count-min sketch per 5-minute window plus a top-K heap for trending topics.”',
links:[['Count–min sketch (Wikipedia)','https://en.wikipedia.org/wiki/Count%E2%80%93min_sketch'],['Streaming algorithm (Wikipedia)','https://en.wikipedia.org/wiki/Streaming_algorithm']]},

{id:'merkle',cat:'Distributed algorithms',t:'Merkle trees',sum:'Comparing huge datasets by comparing a few hashes.',
def:'A Merkle tree is a tree of hashes: each leaf is the hash of a block of data and each parent is the hash of its children. If two trees have the same root hash, the data is identical.',
ex:'Two replicas each hold 1 TB. Instead of sending all the data to compare, they compare root hashes, then walk down only the branches that differ, finding the few changed ranges in a handful of steps.',
body:`<h4>How it’s used</h4><ul><li><b>Replica repair</b>: Dynamo and Cassandra use Merkle trees for anti-entropy between replicas.</li><li><b>Sync</b>: Git uses a similar idea to find changed files; file-sync tools find changed chunks.</li><li><b>Integrity</b>: verify that a downloaded chunk belongs to a file with a known root hash, as in BitTorrent and blockchains.</li></ul>
<h4>Cost</h4><p>Finding a single changed block takes about log(n) hash comparisons. Trees must be rebuilt or updated when data changes.</p>`,
pit:['Rebuilding the whole tree on every small change.'],
say:'“Replicas compare Merkle trees of key ranges and copy only the ranges that differ.”',
links:[['Merkle tree (Wikipedia)','https://en.wikipedia.org/wiki/Merkle_tree']]},

{id:'locks',cat:'Distributed algorithms',t:'Distributed locks',sum:'Making sure only one worker does something at a time across machines.',
def:'A distributed lock lets one process across many machines hold exclusive access to a resource for a limited time (a lease).',
ex:'Two workers might both pick the same “send monthly invoice” job. Each tries SET lock:invoice:42 &lt;id&gt; NX PX 30000 in Redis; only one succeeds and sends it.',
body:`<h4>Implementations</h4><ul><li><b>Redis</b>: SET key value NX PX ttl to acquire; delete it only if the value is still yours (use a small Lua script). Fast, but best for efficiency rather than strict correctness.</li><li><b>Consensus stores</b> (etcd, ZooKeeper): leases tied to sessions, with ordering guarantees. Use these when correctness matters.</li><li><b>Database</b>: row locks or advisory locks; simple when everything is already in one database.</li></ul>
<h4>Leases and pauses</h4><p>Locks must expire so that a crashed holder doesn’t block everyone forever. But a holder that pauses (garbage collection) can outlive its lease and keep acting. Protect the resource with <b>fencing tokens</b> (see leader election).</p>
<h4>Avoid locks when you can</h4><p>Often better: idempotent operations, conditional updates (compare-and-set), unique constraints, or routing all work for one key to one owner (partitioning).</p>`,
pit:['Locks without expiry.','Assuming a Redis lock is safe for money movements.','Holding a lock across slow network calls.'],
say:'“Job claiming uses compare-and-set on the job row; a lock is only an optimisation, and the write is fenced.”',
links:[['How to do distributed locking (Martin Kleppmann)','https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html'],['Distributed locks with Redis (Redis docs)','https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/']]},

{id:'ids',cat:'Distributed algorithms',t:'Unique ID generation',sum:'Auto-increment, UUIDs, Snowflake IDs and ID ranges.',
def:'Distributed systems need IDs that are unique across many servers, ideally sortable by time and compact.',
ex:'A social app creates 50,000 posts a second on 200 servers. Snowflake-style IDs are generated locally on each server, never collide, and sort roughly by creation time.',
body:`<h4>Options</h4><ul><li><b>Database auto-increment</b>: simple and ordered, but one bottleneck and hard across shards. Trick: each shard uses a different start and step.</li><li><b>UUID v4</b>: random 128-bit, no coordination, but large and random, so B-tree index inserts scatter. <b>UUID v7</b> puts a timestamp first, so it sorts by time.</li><li><b>Snowflake</b> (64-bit): 41 bits of milliseconds + 10 bits of machine ID + 12 bits of sequence, about 4,096 IDs per millisecond per machine.</li><li><b>Range allocation</b>: servers lease blocks (1,000 IDs at a time) from a central counter.</li><li><b>ULID / KSUID</b>: time-sortable, string-friendly alternatives.</li></ul>
<h4>Short codes</h4><p>Encode a numeric ID in base62 (a–z, A–Z, 0–9) for short URLs. 7 characters give 62<sup>7</sup> ≈ 3.5 trillion codes. Encode or shuffle the IDs if they shouldn’t be guessable.</p>`,
pit:['Exposing sequential IDs that leak business volume or allow enumeration.','Clock going backwards with Snowflake-style generators (must wait or fail).'],
say:'“Snowflake-style 64-bit IDs: time-sortable and generated locally, with machine IDs assigned through a coordination store.”',
links:[['Snowflake ID (Wikipedia)','https://en.wikipedia.org/wiki/Snowflake_ID'],['Universally unique identifier (Wikipedia)','https://en.wikipedia.org/wiki/Universally_unique_identifier']]},

{id:'rate-limit-algos',cat:'Distributed algorithms',t:'Rate limiting algorithms',sum:'Token bucket, leaky bucket, fixed and sliding windows.',
def:'Rate limiting controls how many requests a client can make in a time period, to protect services from abuse and overload.',
ex:'An OTP endpoint allows 3 requests per phone number per 10 minutes. The 4th returns HTTP 429 with Retry-After: 420.',
body:`<h4>Algorithms</h4><ul><li><b>Token bucket</b>: tokens refill at a steady rate up to a capacity; each request spends one. Allows short bursts. Most common.</li><li><b>Leaky bucket</b>: requests drain from a queue at a fixed rate, which smooths output.</li><li><b>Fixed window counter</b>: count per minute. Simple, but allows double the limit at window edges.</li><li><b>Sliding window log</b>: keep a timestamp per request (a Redis sorted set). Exact, but uses more memory.</li><li><b>Sliding window counter</b>: blends the current and previous window counts. Accurate and cheap.</li></ul>
<h4>Distributed limits</h4><ul><li>Keep counters in Redis and update them atomically (INCR with EXPIRE, or a Lua script).</li><li>Or allow small inaccuracy with local counters synced periodically.</li><li>Choose the key: user, API key, IP, endpoint, or a combination.</li></ul>
<h4>Responses</h4><p>HTTP 429 with Retry-After and rate-limit headers. Fail open (allow) or fail closed (block) if the limiter itself is down: decide per endpoint.</p>`,
pit:['Rate limiting only by IP (shared networks, mobile carriers).','No limit on login or OTP endpoints.'],
say:'“A token bucket per API key in Redis via a Lua script; 429 with Retry-After when exceeded.”',
links:[['What is rate limiting? (Cloudflare)','https://www.cloudflare.com/learning/bots/what-is-rate-limiting/'],['Token bucket (Wikipedia)','https://en.wikipedia.org/wiki/Token_bucket']]}
]);
window.HLD_TOPICS=(window.HLD_TOPICS||[]).concat([
{id:'resilience',cat:'Reliability',t:'Timeouts, retries, circuit breakers and bulkheads',sum:'Stopping one slow dependency from taking the whole system down.',
def:'Resilience patterns limit how failures spread. <b>Timeouts</b> stop waiting forever, <b>retries</b> handle brief glitches, <b>circuit breakers</b> stop calling a failing service, and <b>bulkheads</b> isolate resources so one problem can’t use them all.',
ex:'The recommendations service slows to 10 seconds. Without protection, every product-page thread waits on it and the whole site hangs. With a 300 ms timeout and a circuit breaker, pages load without recommendations.',
body:`<h4>Timeouts</h4><p>Every network call needs one, set from the dependency’s normal p99 plus a margin. Pass a deadline down the call chain, so downstream services stop work the caller has already given up on.</p>
<h4>Retries</h4><ul><li>Only for idempotent operations and temporary errors (timeouts, 503).</li><li>Exponential backoff with <b>jitter</b> (randomness), so clients don’t retry in sync.</li><li>Cap attempts and use a retry budget, because retries multiply load during an outage (retry storms).</li></ul>
<h4>Circuit breaker</h4><ul><li><b>Closed</b>: calls flow normally, failures are counted.</li><li><b>Open</b>: after too many failures, calls fail immediately (or use a fallback) for a cool-down period.</li><li><b>Half-open</b>: a few trial calls; success closes the circuit again.</li></ul>
<h4>Bulkheads</h4><p>Separate thread pools, connection pools or even server pools per dependency or customer tier, so one overloaded part can’t exhaust shared resources.</p>
<h4>Graceful degradation</h4><p>Serve cached or default content, hide non-essential features, and keep the core path (checkout, playback) working.</p>`,
pit:['No timeout on HTTP clients (some default to infinite).','Retrying at every layer, which multiplies load many times over.','Retrying non-idempotent writes.'],
say:'“Every call has a timeout and a deadline; retries use backoff with jitter; non-critical dependencies sit behind circuit breakers with fallbacks.”',
links:[['CircuitBreaker (Martin Fowler)','https://martinfowler.com/bliki/CircuitBreaker.html'],['Timeouts, retries and backoff with jitter (Amazon Builders’ Library)','https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/']]},

{id:'multiregion',cat:'Reliability',t:'Failover, multi-region, RPO and RTO',sum:'Surviving the loss of a server, a zone or a whole region.',
def:'Failover moves traffic from a failed component to a healthy copy. <b>RPO</b> (recovery point objective) is how much data you may lose; <b>RTO</b> (recovery time objective) is how long recovery may take.',
ex:'A bank sets RPO = 0 and RTO = 5 minutes: no committed transaction may be lost, and service must resume within 5 minutes even if a whole region goes down.',
body:`<h4>Failure domains</h4><p>Server → rack → availability zone (a separate data centre) → region (a separate geography). Spread copies across zones by default; across regions for the highest availability or for global users.</p>
<h4>Patterns</h4><ul><li><b>Backup and restore</b>: cheapest; RTO of hours.</li><li><b>Pilot light / warm standby</b>: a scaled-down copy runs in another region, ready to scale up; RTO of minutes.</li><li><b>Active-passive</b>: a full standby takes over on failure.</li><li><b>Active-active</b>: every region serves traffic all the time; lowest RTO, but data sync and conflicts get hard.</li></ul>
<h4>Data across regions</h4><ul><li>Synchronous replication gives RPO = 0 but adds cross-region latency to every write.</li><li>Asynchronous replication is faster, but you lose the last few seconds of writes on failover.</li><li>Home each user’s data in one region (geo-partitioning) to avoid cross-region conflicts.</li></ul>
<h4>Practise failover</h4><p>Run regular game days and chaos tests. A failover that has never been tested usually fails when it’s needed.</p>`,
pit:['Calling it “multi-region” when the database lives in one region.','Never testing failover.'],
say:'“Active-active across two regions with users homed by geography; async replication gives an RPO of seconds and an RTO of minutes via DNS failover.”',
links:[['Disaster recovery options in the cloud (AWS whitepaper)','https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html'],['Reliability pillar (AWS Well-Architected)','https://docs.aws.amazon.com/wellarchitected/latest/framework/reliability.html']]},

{id:'backpressure',cat:'Reliability',t:'Backpressure, load shedding and autoscaling',sum:'What a system should do when more work arrives than it can handle.',
def:'<b>Backpressure</b> signals producers to slow down. <b>Load shedding</b> deliberately rejects some requests to keep the rest fast. <b>Autoscaling</b> adds capacity, but it takes minutes, so the first two cover the gap.',
ex:'A flash sale sends 50× normal traffic. The site shows a virtual waiting room to excess users and sheds low-priority traffic (recommendations), keeping checkout fast for those already in.',
body:`<h4>Why systems collapse under overload</h4><p>Queues grow, latency rises, clients time out and retry, which adds more load. Without limits, throughput can drop to near zero (congestion collapse).</p>
<h4>Tools</h4><ul><li><b>Bounded queues</b> and concurrency limits per service.</li><li><b>Load shedding by priority</b>: keep checkout, drop analytics; return 503 with Retry-After early, instead of timing out late.</li><li><b>Backpressure</b> in streams: consumers pull at their own pace (Kafka) or signal producers to pause.</li><li><b>Waiting rooms and queues</b> for ticket drops and sales.</li><li><b>Autoscaling</b> on CPU, queue depth or request rate, with pre-scaling before known events.</li></ul>`,
pit:['Unbounded queues that hide overload until memory runs out.','Relying on autoscaling alone for sudden spikes.'],
say:'“Each service has a concurrency limit and sheds low-priority traffic first; we pre-scale before the sale and use a waiting room above capacity.”',
links:[['Using load shedding to avoid overload (Amazon Builders’ Library)','https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/'],['Back pressure (Wikipedia)','https://en.wikipedia.org/wiki/Back_pressure']]},

{id:'observability',cat:'Reliability',t:'Observability: metrics, logs, traces and SLOs',sum:'Knowing what your system is doing, and why it broke.',
def:'Observability is how well you can understand a system’s internal state from its outputs: <b>metrics</b> (numbers over time), <b>logs</b> (events) and <b>traces</b> (a request’s path across services).',
ex:'Checkout p99 jumps from 300 ms to 4 s. A trace shows 3.6 s spent in the coupon service, and its logs show a database index was dropped in the last deploy.',
body:`<h4>Metrics</h4><ul><li>Golden signals: latency, traffic, errors, saturation (Google SRE). Or RED (rate, errors, duration) for services and USE (utilisation, saturation, errors) for resources.</li><li>Cheap to store; good for dashboards and alerts.</li></ul>
<h4>Logs</h4><ul><li>Structured JSON with a request ID, user ID and service name.</li><li>Centralised (ELK, Loki, cloud logging) with retention limits; sample noisy logs.</li></ul>
<h4>Traces</h4><ul><li>A trace ID passes through every hop; each service records spans with timings.</li><li>OpenTelemetry is the standard for collecting all three signals.</li></ul>
<h4>SLOs and alerting</h4><ul><li>Alert on symptoms users feel (error rate, latency SLO burn rate), not on every CPU spike.</li><li>Every alert should require human action; route others to tickets or dashboards.</li></ul>`,
pit:['Logging without request IDs.','Alerting on causes (CPU) instead of user-facing symptoms.','No tracing in a microservices system.'],
say:'“We track golden signals per service, use OpenTelemetry traces across all hops, and alert on SLO burn rate.”',
links:[['Monitoring distributed systems (Google SRE book)','https://sre.google/sre-book/monitoring-distributed-systems/'],['OpenTelemetry: what is observability?','https://opentelemetry.io/docs/concepts/observability-primer/']]},

{id:'deploys',cat:'Reliability',t:'Safe deployments: blue-green, canary and feature flags',sum:'Shipping changes without causing outages.',
def:'Most outages are caused by changes. Safe deployment strategies limit how many users a bad change can hit, and make rollback fast.',
ex:'A new pricing service version goes to 1% of traffic (canary). Error rates rise, so the rollout stops automatically and rolls back before 99% of users notice.',
body:`<h4>Strategies</h4><ul><li><b>Rolling</b>: replace servers a few at a time.</li><li><b>Blue-green</b>: run the new version beside the old one, then switch traffic all at once; switch back to roll back.</li><li><b>Canary</b>: send a small share of traffic to the new version, compare metrics, then widen in steps.</li><li><b>Feature flags</b>: ship code switched off, then turn it on for chosen users; separates deploy from release.</li></ul>
<h4>Database changes</h4><p>Use expand-and-contract migrations: add the new column, write both, backfill, switch reads, then remove the old column. This keeps old and new code versions compatible during rollout.</p>
<h4>CI/CD</h4><p>Automated tests, builds and deploys on every merge, with automated rollback on bad metrics.</p>`,
pit:['Database migrations that break the old version during rollout.','Feature flags that are never cleaned up.'],
say:'“Canary deploys with automatic rollback on SLO breach; schema changes use expand-and-contract.”',
links:[['Feature toggles (Martin Fowler)','https://martinfowler.com/articles/feature-toggles.html'],['BlueGreenDeployment (Martin Fowler)','https://martinfowler.com/bliki/BlueGreenDeployment.html']]},

{id:'auth',cat:'Security',t:'Authentication and authorisation: sessions, JWT and OAuth',sum:'Who you are, what you’re allowed to do, and how tokens prove it.',
def:'<b>Authentication</b> verifies identity (login). <b>Authorisation</b> decides what an identity may do. Sessions or tokens carry the result between requests.',
ex:'You click “Sign in with Google”. Google authenticates you and returns tokens to the app (OAuth 2.0 + OpenID Connect). The app then checks on every request whether you may edit this document (authorisation).',
body:`<h4>Sessions vs tokens</h4><ul><li><b>Server sessions</b>: a random session ID in a cookie; session data in Redis. Easy to revoke.</li><li><b>JWT</b>: a signed token containing claims (user ID, roles, expiry). Any service can verify it without a lookup, but revoking it before expiry is hard, so keep access tokens short-lived (5–15 minutes) with refresh tokens.</li></ul>
<h4>OAuth 2.0 and OpenID Connect</h4><ul><li>OAuth 2.0 lets an app act on a user’s behalf with limited scopes, without seeing their password.</li><li>OIDC adds identity (who logged in) on top. This is how “Sign in with Google” and single sign-on work.</li><li>Use the authorization code flow with PKCE for web and mobile apps.</li></ul>
<h4>Authorisation models</h4><p>RBAC (roles), ABAC (attributes like department or region), and relationship-based access (Google Zanzibar style: “user X is editor of doc Y”).</p>
<h4>Basics</h4><p>Hash passwords with bcrypt, scrypt or Argon2; use MFA; rate-limit logins; always use HTTPS; store tokens in secure, HTTP-only cookies.</p>`,
pit:['Long-lived JWTs with no way to revoke them.','Checking authorisation only in the UI.','Storing passwords with fast hashes like MD5 or SHA-1.'],
say:'“OIDC login, short-lived JWT access tokens validated at the gateway, refresh tokens in HTTP-only cookies, and permission checks in each service.”',
links:[['OAuth 2.0 (oauth.net)','https://oauth.net/2/'],['Authentication cheat sheet (OWASP)','https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html']]},

{id:'security',cat:'Security',t:'Encryption, secrets, WAF and DDoS protection',sum:'Protecting data in transit, at rest, and the system from attacks.',
def:'Security in system design covers encrypting data, managing secrets and keys, and defending against abusive or malicious traffic.',
ex:'A health app encrypts all traffic with TLS, encrypts records at rest with keys from a key management service, keeps database passwords in a secrets manager, and puts a WAF and DDoS protection in front of its API.',
body:`<h4>Encryption</h4><ul><li><b>In transit</b>: TLS everywhere, including between internal services (mTLS in a service mesh).</li><li><b>At rest</b>: disks and databases encrypted; field-level encryption for very sensitive data (card numbers, health data).</li><li><b>Envelope encryption</b>: a key management service (KMS) protects the master key; data keys encrypt the data and are themselves encrypted by the master key.</li></ul>
<h4>Secrets</h4><p>Never in code or images. Use a secrets manager (Vault, cloud secret stores) with rotation and access auditing.</p>
<h4>Edge defences</h4><ul><li><b>DDoS protection</b> at the CDN or edge absorbs floods.</li><li><b>WAF</b> blocks common attacks (SQL injection, cross-site scripting) and bots.</li><li>Rate limits, CAPTCHAs and bot detection on sensitive actions.</li></ul>
<h4>Principles</h4><p>Least privilege, defence in depth, audit logs, and keeping personal data minimal (data residency laws like India’s DPDP Act and Europe’s GDPR).</p>`,
pit:['Secrets in environment files committed to Git.','Unencrypted internal traffic “because it’s inside the network”.'],
say:'“TLS everywhere with mTLS inside, KMS envelope encryption at rest, secrets in a manager with rotation, and WAF plus DDoS protection at the edge.”',
links:[['What is a WAF? (Cloudflare)','https://www.cloudflare.com/learning/ddos/glossary/web-application-firewall-waf/'],['OWASP Top 10','https://owasp.org/www-project-top-ten/']]},

{id:'feeds',cat:'Patterns',t:'News feeds: fan-out on write vs read',sum:'Precompute timelines, build them on demand, or mix both.',
def:'A news feed shows each user recent posts from the accounts they follow. The core choice is <b>when</b> to assemble it: when a post is written (push) or when a user reads (pull).',
ex:'A user with 200 followers posts: pushing the post ID into 200 feed lists is cheap. A film star with 30 million followers posts: pushing 30 million writes is too slow, so their posts are pulled at read time instead.',
body:`<h4>Fan-out on write (push)</h4><ul><li>When someone posts, workers insert the post ID into each follower’s feed (a Redis list or wide-column row).</li><li>Reads are one fast lookup.</li><li>Expensive for users with huge followings; wasted on inactive followers.</li></ul>
<h4>Fan-out on read (pull)</h4><ul><li>At read time, fetch recent posts from everyone the user follows and merge them.</li><li>No write amplification, but slow reads for users who follow many accounts.</li></ul>
<h4>Hybrid (what large platforms do)</h4><ul><li>Push for normal accounts; pull for celebrities and merge at read time.</li><li>Skip fan-out to inactive users; build their feed when they return.</li><li>Keep only the latest few hundred IDs per feed; older pages come from storage.</li></ul>
<h4>Ranking and pagination</h4><p>Candidate generation (recent posts) → ranking model (engagement prediction) → filtering (blocked users, duplicates). Paginate with cursors, not offsets, because new posts keep arriving.</p>`,
pit:['Pure push with celebrity accounts.','Offset pagination on a live feed.'],
say:'“Hybrid fan-out: push to active followers for normal users, pull for accounts with more than about 10,000 followers, merged and ranked at read time.”',
links:[['Fan-out (software) (Wikipedia)','https://en.wikipedia.org/wiki/Fan-out_(software)'],['System Design Primer: Twitter timeline (GitHub)','https://github.com/donnemartin/system-design-primer/blob/master/solutions/system_design/twitter/README.md']]},

{id:'video',cat:'Patterns',t:'Video streaming: transcoding, adaptive bitrate and CDNs',sum:'How YouTube and Netflix-style systems upload, process and play video.',
def:'Video platforms convert each upload into many qualities and small segments, then stream segments from CDNs, with the player switching quality as network speed changes (adaptive bitrate).',
ex:'You upload a 1 GB 4K video. It’s split into chunks, transcoded in parallel into 240p to 4K, packaged as HLS segments of a few seconds each, and pushed to CDNs. On a slow train connection, your phone switches to 480p without stopping.',
body:`<h4>Upload path</h4><ol><li>The client uploads directly to object storage (resumable, multipart, pre-signed URLs).</li><li>An event starts a processing workflow (an orchestrator with a DAG of tasks).</li><li>The video is split into chunks, transcoded in parallel into several resolutions and codecs, thumbnails are generated, and content checks run.</li><li>Outputs are packaged as HLS or DASH: a manifest plus segments of 2–6 seconds.</li></ol>
<h4>Playback path</h4><ul><li>The player fetches the manifest, then segments from the nearest CDN edge.</li><li><b>Adaptive bitrate</b>: the player measures bandwidth and buffer level, and picks the quality of the next segment.</li><li>Popular videos are cached at the edge; long-tail videos come from origin storage, possibly through an origin shield.</li></ul>
<h4>Scale points</h4><ul><li>Storage grows with every rendition; keep fewer renditions for rarely watched videos.</li><li>View counts and watch history go through a stream (Kafka), not synchronous database writes.</li><li>Live streaming adds ingest servers and low-latency segment delivery.</li></ul>`,
pit:['Streaming video through your app servers.','Transcoding synchronously inside the upload request.'],
say:'“Uploads go straight to object storage; a DAG of transcoding workers produces HLS renditions; playback is CDN-served with adaptive bitrate.”',
links:[['Adaptive bitrate streaming (Wikipedia)','https://en.wikipedia.org/wiki/Adaptive_bitrate_streaming'],['HTTP Live Streaming (Apple Developer)','https://developer.apple.com/streaming/']]},

{id:'collab',cat:'Patterns',t:'Real-time collaboration: OT and CRDTs',sum:'How Google Docs-style editors merge everyone’s edits.',
def:'Collaborative editors let many people edit the same document at once. <b>Operational transformation (OT)</b> adjusts concurrent operations against each other via a server; <b>CRDTs</b> are data structures whose copies merge automatically in any order.',
ex:'Two people type into the same sentence at the same moment. With OT, the server transforms the second edit’s position so both insertions land correctly. With a CRDT, each character has a unique position ID, so all copies converge without a central server.',
body:`<h4>Operational transformation</h4><ul><li>Clients send operations (insert “a” at position 5).</li><li>A central server orders operations and transforms concurrent ones (shift positions).</li><li>Proven at scale (Google Docs), but needs a central authority per document.</li></ul>
<h4>CRDTs</h4><ul><li>Conflict-free replicated data types: counters, sets, maps, lists and text designed so merging is order-independent.</li><li>Work offline and peer-to-peer; replicas converge eventually.</li><li>Cost: extra metadata per element. Libraries: Yjs, Automerge.</li></ul>
<h4>System pieces</h4><ul><li>WebSocket connections to a collaboration service; one owner (a shard) per document.</li><li>Operation log plus periodic snapshots in storage.</li><li>Presence (cursors, who’s online) as lightweight ephemeral messages.</li><li>Version history from the operation log.</li></ul>`,
pit:['Locking the whole document while one person types.','Sending the full document on every keystroke.'],
say:'“Each document is owned by one collaboration server; edits flow over WebSockets as OT operations or CRDT updates, with an operation log and periodic snapshots.”',
links:[['Conflict-free replicated data type (Wikipedia)','https://en.wikipedia.org/wiki/Conflict-free_replicated_data_type'],['About CRDTs (crdt.tech)','https://crdt.tech/']]},

{id:'microservices',cat:'Patterns',t:'Microservices: discovery, service mesh and communication',sum:'How many small services find and talk to each other safely.',
def:'In a microservices architecture, the system is a set of independently deployable services. They need ways to find each other (service discovery), communicate reliably, and stay observable.',
ex:'A food-delivery platform has order, restaurant, payment, delivery and notification services. The order service finds healthy payment instances through service discovery and calls them over gRPC with mTLS added by a sidecar proxy.',
body:`<h4>Service discovery</h4><ul><li>Services register their address with a registry (Consul, etcd, Kubernetes DNS).</li><li><b>Client-side</b> discovery: the caller looks up instances and balances load itself.</li><li><b>Server-side</b>: the caller hits a load balancer or DNS name that knows the instances.</li></ul>
<h4>Communication</h4><ul><li>Synchronous (REST, gRPC) for queries that need an answer now.</li><li>Asynchronous events for workflows and data propagation, which reduces coupling.</li><li>Avoid long synchronous chains: availability multiplies down the chain.</li></ul>
<h4>Service mesh</h4><p>A sidecar proxy next to every service handles mTLS, retries, timeouts, traffic splitting and metrics, managed by a central control plane (Istio, Linkerd).</p>
<h4>Data ownership</h4><p>Each service owns its database. Others use its API or events, never its tables.</p>
<h4>When not to</h4><p>Small teams and early products move faster with a well-structured monolith.</p>`,
pit:['A “distributed monolith”: services that must all deploy together.','Shared databases between services.'],
say:'“Services own their data, discover each other through the platform’s DNS, and use a mesh for mTLS, retries and metrics.”',
links:[['Microservices (Martin Fowler)','https://martinfowler.com/articles/microservices.html'],['Service discovery patterns (microservices.io)','https://microservices.io/patterns/server-side-discovery.html']]},

{id:'vector-search',cat:'Patterns',t:'Vector databases and semantic search',sum:'Finding items by meaning using embeddings and nearest-neighbour search.',
def:'An embedding model turns text, images or audio into vectors of numbers, so that similar meanings are close together. A vector database finds the nearest vectors to a query quickly.',
ex:'A support bot embeds 50,000 help articles. When a user asks “refund not received”, it finds the articles closest in meaning, even if they use the words “money back delayed”, and passes them to a language model (retrieval-augmented generation).',
body:`<h4>How it works</h4><ol><li>Embed each item into a vector (for example 768 or 1,536 dimensions).</li><li>Build an approximate nearest-neighbour (ANN) index such as HNSW (a layered graph) or IVF (clusters).</li><li>Embed the query and fetch the top-k most similar vectors (cosine similarity or dot product).</li></ol>
<h4>Trade-offs</h4><ul><li>ANN trades a little accuracy for big speed gains; tune recall against latency.</li><li>Memory heavy: 100 million vectors × 768 floats is about 300 GB before compression (quantisation helps).</li><li>Combine with keyword search (hybrid search) and metadata filters for best results.</li></ul>
<h4>Where it’s used</h4><p>Semantic search, recommendations (“similar items”), deduplication, and retrieval for AI assistants.</p>`,
pit:['Re-embedding everything when the model changes, without a plan.','Vector search alone where exact keyword matches matter (product codes).'],
say:'“Hybrid retrieval: BM25 keyword search plus an HNSW vector index, merged and re-ranked.”',
links:[['Nearest neighbor search (Wikipedia)','https://en.wikipedia.org/wiki/Nearest_neighbor_search'],['Hierarchical navigable small world (Wikipedia)','https://en.wikipedia.org/wiki/Hierarchical_navigable_small_world']]},

{id:'batch-stream',cat:'Patterns',t:'Batch vs stream processing',sum:'Processing data in large scheduled chunks, or continuously as it arrives.',
def:'<b>Batch processing</b> runs over large, bounded datasets on a schedule (Spark, MapReduce). <b>Stream processing</b> handles unbounded event streams continuously with low latency (Flink, Kafka Streams).',
ex:'An ads platform computes advertiser invoices nightly in batch, but detects click fraud in a stream within seconds of the clicks happening.',
body:`<h4>Batch</h4><ul><li>High throughput, simple to reason about, easy to re-run when code has a bug.</li><li>Results are hours old.</li></ul>
<h4>Streaming</h4><ul><li>Results in seconds; needs state, checkpoints and careful handling of late or out-of-order events.</li><li><b>Windows</b>: tumbling (fixed blocks), sliding, and session windows.</li><li><b>Event time vs processing time</b>, with watermarks to decide when a window is complete.</li></ul>
<h4>Architectures</h4><ul><li><b>Lambda</b>: a batch layer for accuracy plus a speed layer for freshness. Two codebases.</li><li><b>Kappa</b>: streams only; re-process by replaying the log.</li></ul>
<h4>Storage around them</h4><p>Raw events in a data lake (object storage in columnar formats like Parquet); aggregates in a warehouse or serving database.</p>`,
pit:['Real-time pipelines for data nobody needs in real time.','Ignoring late-arriving events.'],
say:'“Clicks stream through Kafka into Flink for minute-level aggregates; nightly batch jobs reconcile the exact totals.”',
links:[['Stream processing (Wikipedia)','https://en.wikipedia.org/wiki/Stream_processing'],['Lambda architecture (Wikipedia)','https://en.wikipedia.org/wiki/Lambda_architecture']]}
]);
window.HLD_GUIDE=[
{id:'g-what',t:'What HLD is, and what interviewers look for',html:`
<p class="glead">High-level design (HLD) is deciding the big pieces of a system and how data flows between them: clients, entry points, services, storage, caches, queues, and how they scale and fail. Low-level design (LLD) is the classes and code inside one piece.</p>
<p>A system design interview isn’t a test of one right answer. Interviewers watch <b>how you think</b>:</p>
<ul class="gl">
<li><b>Scoping:</b> do you ask what matters before drawing boxes?</li>
<li><b>Numbers:</b> do your choices follow from traffic and data size, or from habit?</li>
<li><b>Trade-offs:</b> can you say what each choice costs, and what you’d pick instead under different constraints?</li>
<li><b>Depth:</b> can you go deep on the one or two hardest parts?</li>
<li><b>Communication:</b> do you drive the conversation, summarise, and check in?</li>
</ul>
<p>In the real world the same thinking applies, with more emphasis on cost, team skills, existing systems, and what can be built and operated safely.</p>`},

{id:'g-framework',t:'The 7-step framework (45-minute interview)',html:`
<p class="glead">Almost every one of the common design questions can be answered with the same seven steps. The time budget keeps you from spending 20 minutes on requirements or diving into a database before the overall picture exists.</p>
<div class="gsteps">
<div><b>1. Clarify requirements</b><span>~5 min</span><p><b>Functional:</b> the 3–5 core features (post, follow, view feed). Say what’s out of scope.<br><b>Non-functional:</b> users and traffic, read/write ratio, latency target, availability, consistency, durability, data retention, regions, compliance.</p></div>
<div><b>2. Estimate the scale</b><span>~5 min</span><p>Daily users → requests per second (average and peak) → storage per year → bandwidth → cache memory → rough server count. State assumptions out loud and round.</p></div>
<div><b>3. Define the API</b><span>~3 min</span><p>The main endpoints with inputs and outputs. Mark which are read-heavy, which need idempotency keys, and how lists paginate (cursors).</p></div>
<div><b>4. Sketch the data model</b><span>~5 min</span><p>Main entities and keys, shaped by the queries. Choose the store per entity (relational, key-value, wide-column, object, search) and say why.</p></div>
<div><b>5. Draw the high-level design</b><span>~10 min</span><p>Walk one request per core feature from client to storage and back: DNS → CDN → load balancer → services → cache → database, plus queues and workers for slow work. Keep it simple first.</p></div>
<div><b>6. Deep dive</b><span>~12 min</span><p>Pick the 2–3 hardest problems (hot keys, fan-out, consistency, real-time delivery, failures). Find the bottleneck with numbers, then fix it: cache, shard, queue, replicate, precompute.</p></div>
<div><b>7. Wrap up</b><span>~3 min</span><p>Summarise, name the trade-offs you made, how you’d monitor it, what fails first at 10× traffic, and what you’d build next.</p></div>
</div>
<h4>Questions to ask in step 1</h4>
<ul class="gl two">
<li>Who are the users, and how many daily?</li><li>Which features are must-haves for this discussion?</li>
<li>Read-heavy or write-heavy?</li><li>How fresh must data be? Can it be seconds stale?</li>
<li>What happens if data is lost? Money involved?</li><li>Global or one country?</li>
<li>Expected peaks (sales, matches, festivals)?</li><li>Mobile, web, or other services as clients?</li>
<li>Any latency target (for example p99 under 200 ms)?</li><li>How long is data kept?</li>
</ul>`},

{id:'g-estimate',t:'Back-of-the-envelope estimation',html:`
<p class="glead">Estimation turns vague scale into concrete numbers that decide your design: one database or many, cache or not, CDN or not. Precision doesn’t matter; the right order of magnitude does.</p>
<h4>Numbers to memorise</h4>
<div class="gtable"><table>
<tr><th>Quantity</th><th>Approximate value</th></tr>
<tr><td>Seconds in a day</td><td>86,400 ≈ 10<sup>5</sup></td></tr>
<tr><td>1 million requests a day</td><td>≈ 12 per second</td></tr>
<tr><td>Peak vs average traffic</td><td>2–3× (up to 10× for events and sales)</td></tr>
<tr><td>Memory read</td><td>~100 ns</td></tr>
<tr><td>SSD random read</td><td>~100 µs</td></tr>
<tr><td>Round trip in one data centre</td><td>~0.5 ms</td></tr>
<tr><td>Round trip across continents</td><td>~150 ms</td></tr>
<tr><td>One app server (simple requests)</td><td>~1,000–5,000 requests/sec</td></tr>
<tr><td>One relational database (simple indexed queries)</td><td>~5,000–20,000 reads/sec, ~1,000–5,000 writes/sec</td></tr>
<tr><td>One Redis node</td><td>~100,000+ operations/sec</td></tr>
<tr><td>One WebSocket server</td><td>~50,000–100,000+ open connections</td></tr>
<tr><td>Kafka partition</td><td>~10 MB/s or more</td></tr>
<tr><td>KB / MB / GB / TB / PB</td><td>10<sup>3</sup> / 10<sup>6</sup> / 10<sup>9</sup> / 10<sup>12</sup> / 10<sup>15</sup> bytes</td></tr>
</table></div>
<p class="gnote">Server and database throughput vary hugely with hardware and query cost. Treat these as starting points and say so in the interview.</p>
<h4>The formulas</h4>
<ul class="gl">
<li><b>Average QPS</b> = daily users × actions per user per day ÷ 86,400</li>
<li><b>Peak QPS</b> = average × 2 to 3</li>
<li><b>Write QPS</b> = read QPS ÷ read/write ratio</li>
<li><b>Storage per year</b> = writes per day × size per write × 365 (× replication factor, often 3)</li>
<li><b>Bandwidth</b> = QPS × response size</li>
<li><b>Cache memory</b> = about 20% of daily read data (the 80/20 rule: a fifth of items get most reads)</li>
<li><b>Servers</b> = peak QPS ÷ capacity per server, plus headroom (often 30–50%) and N+1 for failures</li>
</ul>
<h4>Worked example: a photo-sharing app</h4>
<div class="gex"><p><b>Assume</b> 50M daily users; each views 50 photos and uploads 0.2 photos a day; 300 KB per photo (compressed), plus 1 KB of metadata.</p>
<p><b>Reads:</b> 50M × 50 = 2.5B a day ÷ 10<sup>5</sup> ≈ <b>25,000/sec</b>, peak ≈ 75,000/sec.<br>
<b>Uploads:</b> 50M × 0.2 = 10M a day ≈ <b>115/sec</b>. Read/write ratio ≈ 250:1, so this is read-heavy: CDN and cache matter most.<br>
<b>Storage:</b> 10M × 300 KB = 3 TB a day ≈ <b>1.1 PB a year</b> of photos: object storage, not a database. Metadata: 10M × 1 KB = 10 GB a day, about 3.6 TB a year, which fits a sharded or wide-column store.<br>
<b>Bandwidth out:</b> 25,000 × 300 KB ≈ 7.5 GB/s average, which only a CDN can serve economically.<br>
<b>Conclusion:</b> direct uploads to object storage, CDN for delivery, metadata in a scalable store, a cache for hot metadata, and feed generation as a separate problem.</p></div>
<h4>Worked example: a chat app</h4>
<div class="gex"><p><b>Assume</b> 100M daily users, 40 messages sent each, 100 bytes per message, and 20M users online at peak.</p>
<p><b>Messages:</b> 4B a day ≈ 46,000/sec, peak ~140,000/sec, so this is write-heavy: append-optimised storage partitioned by conversation.<br>
<b>Connections:</b> 20M open WebSockets ÷ ~100,000 per server ≈ <b>200 gateway servers</b>, plus spare capacity.<br>
<b>Storage:</b> 4B × 100 B = 400 GB a day, about 146 TB a year (× 3 replicas ≈ 440 TB).</p></div>`},

{id:'g-think',t:'How to think: the questions that decide the design',html:`
<p class="glead">Across the common design questions, the architecture is decided by a short list of questions. Answer them in this order and most of the design writes itself.</p>
<div class="gq">
<div><b>1. Is it read-heavy or write-heavy?</b><p>Read-heavy (feeds, catalogues, URL redirects): caches, CDNs, read replicas, precomputation. Write-heavy (chat, logs, metrics, location pings): queues to absorb bursts, append-optimised stores (LSM, wide-column), partitioning by the write key.</p></div>
<div><b>2. How fresh and how correct must data be?</b><p>Money, inventory, bookings, unique names need strong consistency and transactions. Likes, views, feeds, recommendations can be eventually consistent, which unlocks caching and async processing.</p></div>
<div><b>3. Does anything need to happen in real time?</b><p>Chat, live location, collaboration and live scores need push (WebSockets or SSE) plus a way to route messages to the right connection (registry + pub/sub).</p></div>
<div><b>4. What shape is the data?</b><p>Key lookups → key-value. Relationships and transactions → relational. Huge append-only events → wide-column or time-series. Big files → object storage. Text search → inverted index. Location → geo index. Similarity → vectors.</p></div>
<div><b>5. Is there fan-out?</b><p>One action that affects many users (a post to followers, a notification to a group) needs a fan-out strategy: push, pull or hybrid, through queues.</p></div>
<div><b>6. Is the load spiky or slow to process?</b><p>Flash sales, uploads and notifications: put a queue in front and process with workers; add waiting rooms and load shedding for extreme peaks.</p></div>
<div><b>7. Where are the users?</b><p>Global users: CDN, geo-DNS, regional deployments, data residency, and a strategy for cross-region consistency.</p></div>
<div><b>8. What must never fail, and what can degrade?</b><p>Protect the core path (playback, checkout, sending a message) with redundancy and isolation; let extras (recommendations, counts) degrade gracefully.</p></div>
</div>`},

{id:'g-archetypes',t:'The 16 archetypes behind common design questions',html:`
<p class="glead">Most “Design X” questions are variations on a small set of archetypes. Recognise the archetype and you know the key challenge and the usual building blocks before you start.</p>
<div class="garch" id="garch"></div>`},

{id:'g-cheat',t:'Requirement → component cheat sheet',html:`
<p class="glead">When a requirement appears, these are the usual answers. Always justify them with numbers.</p>
<div class="gtable"><table>
<tr><th>When you hear…</th><th>Reach for…</th></tr>
<tr><td>Read-heavy, same items read repeatedly</td><td>Cache (Redis), CDN, read replicas</td></tr>
<tr><td>Large files: images, video, documents</td><td>Object storage + CDN, direct uploads with pre-signed URLs</td></tr>
<tr><td>Instant updates to users</td><td>WebSockets / SSE, connection registry, pub/sub</td></tr>
<tr><td>Slow or bursty work</td><td>Message queue + workers, retries, dead-letter queue</td></tr>
<tr><td>Many consumers of the same events</td><td>Kafka / pub/sub topics</td></tr>
<tr><td>Text search, filters, autocomplete</td><td>Search index (inverted index), tries for prefixes</td></tr>
<tr><td>“Near me”, matching by location</td><td>Geo index (geohash, quadtree, H3), in-memory positions</td></tr>
<tr><td>Money, balances, orders</td><td>Relational DB with transactions, idempotency keys, ledger, sagas</td></tr>
<tr><td>Booking limited inventory (seats, rooms)</td><td>Transactions or conditional updates, short holds with expiry, unique constraints</td></tr>
<tr><td>Huge write volume, append-only</td><td>Wide-column / LSM store, partition by entity, Kafka in front</td></tr>
<tr><td>Metrics and sensor data</td><td>Time-series database, rollups, retention</td></tr>
<tr><td>Counts and trending at scale</td><td>Redis counters, stream processing, HyperLogLog, count-min sketch</td></tr>
<tr><td>“Have we seen this before?” at huge scale</td><td>Bloom filter</td></tr>
<tr><td>Unique IDs across servers</td><td>Snowflake-style IDs or ID ranges</td></tr>
<tr><td>Data too big for one database</td><td>Sharding (consistent hashing), or a distributed database</td></tr>
<tr><td>Abuse, spam, expensive endpoints</td><td>Rate limiter, WAF, CAPTCHAs</td></tr>
<tr><td>Global users, high uptime</td><td>Multi-region, geo-DNS, replication, failover drills</td></tr>
<tr><td>Jobs at specific times</td><td>Scheduler (cron / delayed queue) with leader election</td></tr>
<tr><td>Recommendations, “similar items”</td><td>Offline training + online feature store, vector search</td></tr>
<tr><td>Simultaneous editing</td><td>OT or CRDTs over WebSockets, one owner per document</td></tr>
</table></div>`},

{id:'g-ladder',t:'The scaling ladder: what to add at each stage',html:`
<p class="glead">Good designs grow in steps. Adding complexity before the numbers demand it is as wrong as missing it when they do. This is exactly what the playground’s levels test.</p>
<div class="gladder">
<div><b>Stage 1 · ~1K–10K users</b><p>One app server (or serverless), one relational database, backups. Maybe a CDN for static files. Ship and learn.</p></div>
<div><b>Stage 2 · ~100K users</b><p>Separate the database from the app; add a second app server behind a load balancer for uptime; a cache for hot reads; monitoring and alerts.</p></div>
<div><b>Stage 3 · ~1M users</b><p>Autoscaling stateless servers; read replicas with failover; queues and workers for slow work; CDN for media; rate limiting; search index if needed.</p></div>
<div><b>Stage 4 · ~10M users</b><p>Split hot paths into separate services; shard the largest tables or adopt a distributed database; event streams (Kafka); multiple zones everywhere; caching at several layers.</p></div>
<div><b>Stage 5 · ~100M+ users</b><p>Multi-region (active-active or homed users); geo-DNS; cell-based architecture to limit blast radius; dedicated platform teams for storage, streaming and observability; heavy precomputation.</p></div>
</div>`},

{id:'g-levels',t:'What’s expected at each level and difficulty',html:`
<h4>By seniority</h4>
<div class="gtable"><table>
<tr><th>Level</th><th>What interviewers expect</th></tr>
<tr><td><b>Junior / SDE-1</b></td><td>A working, sensible design for the core features; knows the basic components (load balancer, cache, database, queue) and why to use them; reasonable API and schema.</td></tr>
<tr><td><b>Mid / SDE-2</b></td><td>Drives the interview; estimates scale; picks data stores with reasons; handles caching, replication and async work; identifies the main bottleneck and fixes it.</td></tr>
<tr><td><b>Senior / SDE-3</b></td><td>Deep dives into the hardest parts (consistency, fan-out, hot keys, failure handling); discusses trade-offs and alternatives without prompting; considers operations, monitoring and cost.</td></tr>
<tr><td><b>Staff and above</b></td><td>Frames the problem and its business constraints; evolves the design over time; reasons about organisation boundaries, migrations, multi-region and failure domains; knows when not to build something.</td></tr>
</table></div>
<h4>By question difficulty</h4>
<ul class="gl">
<li><b>Easy</b> (URL shortener, pastebin, rate limiter, key-value cache): one main data flow; the test is fundamentals and estimation.</li>
<li><b>Medium</b> (news feed, chat, e-commerce, notification system, typeahead): two or three interacting flows; fan-out, real-time delivery or search appear.</li>
<li><b>Hard</b> (Google Docs, Uber, YouTube, payments, stock exchange, distributed database, Google Maps): strict consistency, real-time at huge scale, heavy media processing or complex distributed coordination. Depth and trade-offs decide the outcome.</li>
</ul>`},

{id:'g-real',t:'Interview vs the real world',html:`
<div class="gtable"><table>
<tr><th>In an interview</th><th>In real projects</th></tr>
<tr><td>Design for the stated scale, often huge</td><td>Design for the next 12–18 months, and keep options open</td></tr>
<tr><td>Name standard components</td><td>Prefer managed services the team already knows</td></tr>
<tr><td>45 minutes, whiteboard</td><td>Design documents, reviews, prototypes and load tests</td></tr>
<tr><td>Cost mentioned briefly</td><td>Cost is often the deciding constraint</td></tr>
<tr><td>Clean greenfield</td><td>Existing systems, migrations, data you can’t lose</td></tr>
<tr><td>Failures discussed in theory</td><td>On-call, runbooks, game days and post-incident reviews</td></tr>
</table></div>
<p>In both, the same habit wins: start from requirements and numbers, choose the simplest design that meets them, and be explicit about trade-offs.</p>`},

{id:'g-mistakes',t:'Common mistakes and red flags',html:`
<ul class="gl">
<li>Jumping to components (“we’ll use Kafka”) before agreeing on requirements.</li>
<li>Skipping estimation, then over- or under-building.</li>
<li>One database for everything at any scale, or microservices for everything at small scale.</li>
<li>No caching for read-heavy systems; caching without an invalidation plan.</li>
<li>Single points of failure (one load balancer, one database with no failover).</li>
<li>Synchronous chains of many services on the user’s request path.</li>
<li>Ignoring hot keys and celebrities.</li>
<li>Eventual consistency for money or inventory.</li>
<li>Retries without idempotency.</li>
<li>Silence: not explaining your reasoning, or not checking in with the interviewer.</li>
<li>Defending a choice instead of discussing its trade-offs when challenged.</li>
</ul>`},

{id:'g-check',t:'One-page checklist',html:`
<ol class="gcheck">
<li>Core features agreed, out-of-scope stated</li>
<li>Users, read/write ratio, peak QPS, storage per year estimated</li>
<li>Latency, availability and consistency targets stated per feature</li>
<li>API endpoints listed, with pagination and idempotency</li>
<li>Data model and a store per entity, with reasons</li>
<li>Request path drawn for each core feature</li>
<li>Caching layer, with invalidation</li>
<li>Async work moved to queues and workers</li>
<li>Scaling plan for the biggest bottleneck (shard key, replicas, partitions)</li>
<li>Hot keys and fan-out handled</li>
<li>No single points of failure; failover described</li>
<li>Security basics: auth, rate limits, encryption</li>
<li>Monitoring and alerts on user-facing symptoms</li>
<li>Trade-offs summarised; what breaks first at 10×</li>
</ol>`}
];
window.HLD_ARCH=[
['Read-heavy lookup','URL shortener, Pastebin, DNS, config service','Serving huge read volume with tiny latency','Cache, CDN, key-value store, read replicas, Bloom filter for misses','Cache hit rate, key design, ID generation'],
['Social feed','Twitter/X, Instagram, LinkedIn, Facebook feed','Fan-out to many followers, celebrities, ranking','Fan-out workers, feed cache, Kafka, ranking service, object storage + CDN for media','Push vs pull vs hybrid fan-out, cursor pagination'],
['Real-time messaging','WhatsApp, Slack, Messenger, Discord','Delivering messages instantly, in order, even offline','WebSocket gateways, connection registry, pub/sub, append-optimised message store, push notifications','Per-conversation ordering, delivery receipts, offline sync'],
['Media streaming','YouTube, Netflix, Spotify, Instagram Reels','Processing and delivering huge media at global scale','Object storage, transcoding workflow, CDN, adaptive bitrate, metadata DB','Renditions, CDN caching, upload pipeline'],
['Location and matching','Uber, Ola, Swiggy, Zomato delivery, Tinder','Tracking moving objects and matching nearby ones fast','Geo index (geohash/H3), in-memory location store, WebSockets, matching service, ETA','Update frequency, sharding by city, matching fairness'],
['Search and discovery','Google search, typeahead, product search, Yelp','Ranking relevant results quickly over huge data','Inverted index, tries, crawlers or CDC pipelines, ranking service, cache','Index freshness, ranking signals, sharded search'],
['Money and ledgers','Payment system, wallet, UPI-style transfers, stock exchange, banking','Never losing or duplicating money','Relational DB with transactions, double-entry ledger, idempotency keys, sagas, reconciliation','Exactly-once effects, audit trail, consistency over latency'],
['Booking and inventory','BookMyShow, hotel booking, airline seats, flash sales','Selling limited stock without overselling under contention','Transactions or conditional updates, temporary holds with expiry, queues and waiting rooms, cache for browsing','Seat locking, hold timeouts, fairness at peak'],
['Counters and analytics','YouTube views, ad click aggregation, top-K, leaderboards, metrics','Counting huge event streams accurately enough, fast','Kafka, stream processing, Redis counters and sorted sets, HyperLogLog, warehouse','Exact vs approximate, windows, late events'],
['Collaboration','Google Docs, Figma, Notion, Miro','Merging simultaneous edits from many users','WebSockets, OT or CRDTs, document owner per shard, operation log, snapshots','Conflict resolution, presence, history'],
['File storage and sync','Dropbox, Google Drive, iCloud','Syncing large files across devices efficiently','Chunking, deduplication by hash, object storage, metadata DB, change notifications','Delta sync, conflict handling, sharing permissions'],
['Notifications','Notification service, email/SMS platform, push alerts','Delivering many messages across channels reliably','Queues per channel, workers, provider integrations, user preferences, retries, rate limits','Priorities, deduplication, respecting quiet hours'],
['Jobs and scheduling','Distributed cron, task queue, CI/CD system, workflow engine','Running jobs exactly when and once they should','Scheduler with leader election, delayed queues, workers, state store, retries','At-least-once vs exactly-once, retries, timeouts'],
['Infrastructure primitives','Rate limiter, key-value store, distributed cache, message queue, ID generator','Correctness and performance of a building block itself','Consistent hashing, replication, quorums, gossip, consensus, LSM storage','CAP choices, partitioning, failure detection'],
['Data pipelines and crawling','Web crawler, log pipeline, ETL, data lake','Processing huge volumes reliably and politely','Queues, workers, Bloom filters for dedupe, object storage, batch and stream processing','Politeness, deduplication, backpressure'],
['Recommendations and AI','Netflix recommendations, TikTok For You, ChatGPT-style assistant, semantic search','Serving personalised or generated results quickly','Offline training, feature store, candidate generation + ranking, vector database, GPU inference','Freshness vs cost, latency budgets, fallbacks']
];
window.HLD_SCEN=`url-shortener|URL shortener (like bit.ly)|lookup|E|read ids|50|1|500|Shorten long URLs and redirect anyone who opens the short link.
pastebin|Pastebin|lookup|E|read ids|20|0.5|5000|Paste text, get a link, and let others read it until it expires.
qr-menu|QR digital menu for cafes|lookup|E|read media|10|0.05|2000|Customers scan a table QR code to see a cafe’s menu with photos and prices.
image-host|Image hosting (like Imgur)|lookup|E|read media ids|40|0.5|300000|Upload an image and share a link that anyone can view.
weather-api|Weather API|lookup|E|read internal|100|0|200|Serve current weather and forecasts for any city to apps.
currency-api|Currency exchange rates API|lookup|E|read internal|100|0|100|Serve live exchange rates to thousands of apps.
status-page|Service status page|lookup|E|read|5|0.01|500|Show whether each of a company’s services is up, with incident updates.
blog|Blogging platform|lookup|E|read media search auth|20|0.05|10000|Writers publish posts with images; readers browse and search them.
wiki|Wiki (like Wikipedia)|lookup|M|read search global|50|0.02|20000|Anyone reads articles; editors update them with full version history.
news-site|News website|lookup|M|read media global|30|0.001|20000|Publish articles that millions read within minutes of breaking news.
docs-site|Developer docs site|lookup|E|read search|20|0|5000|Serve documentation pages with search for a software product.
restaurant-site|Restaurant website builder|lookup|E|read media auth|10|0.05|5000|Small restaurants build a site with menu, photos and contact details.
link-preview|Link preview service|lookup|M|read internal|30|1|2000|Fetch a page’s title and image when a link is pasted into a chat.
dictionary|Online dictionary|lookup|E|read search|20|0|1000|Look up word meanings, with autocomplete as you type.
config-service|Configuration service|infra|M|read internal strong|500|0.01|1000|Serve configuration to thousands of servers and push changes safely.
twitter|Twitter / X timeline|feed|H|feed read media graph ids search notify auth|100|2|300|Post short updates, follow people, and read a home timeline.
instagram|Instagram|feed|H|feed read media ids notify auth|80|0.5|300000|Share photos, follow friends, and scroll a feed of posts.
facebook-feed|Facebook news feed|feed|H|feed read media graph ml auth|100|1|2000|Show each user a ranked feed of posts from friends and pages.
linkedin-feed|LinkedIn feed|feed|M|feed read graph ml auth|30|0.2|2000|Professional posts, connections, and a ranked feed.
reddit|Reddit|feed|M|feed read search media auth|60|1|2000|Communities, posts, comments, and voting to rank them.
hacker-news|Hacker News|feed|E|feed read|30|0.2|500|Post links, vote, comment, and rank the front page.
tiktok|TikTok For You feed|feed|H|feed video media ml global auth|150|0.2|10000000|Endless personalised short videos, ranked by what you watch.
pinterest|Pinterest|feed|M|feed read media search ml auth|50|0.5|200000|Save image pins to boards and browse personalised ideas.
quora|Quora|feed|M|feed read search ml auth|30|0.2|3000|Ask questions, write answers, and follow topics.
stack-overflow|Stack Overflow|feed|M|read search auth|40|0.1|3000|Questions, answers, votes and reputation for programmers.
medium|Medium|feed|M|read media search ml auth|20|0.02|20000|Publish long-form articles and recommend them to readers.
stories|Instagram Stories|feed|H|feed video media rt auth|60|0.5|2000000|Photo and video stories that disappear after 24 hours.
comments|Comment system for videos|feed|M|read rt notify auth|40|1|500|Threaded comments with replies, likes and sorting.
sharechat|Regional social app (like ShareChat)|feed|H|feed media video ml global auth|100|0.3|3000000|Short video and image feed in many Indian languages.
follow-graph|Follow / friend graph service|feed|M|graph read internal|200|0.5|100|Store who follows whom and answer follower queries fast.
whatsapp|WhatsApp|chat|H|rt presence notify media ids global auth|60|40|100|One-to-one and group messages, delivered instantly, even after being offline.
slack|Slack|chat|H|rt presence search notify files auth|80|30|300|Team channels, direct messages, search and file sharing.
discord|Discord|chat|H|rt presence media notify auth|100|50|200|Servers, channels, voice rooms and real-time chat.
messenger|Facebook Messenger|chat|H|rt presence notify media global auth|50|30|150|Chat with friends across web and mobile with read receipts.
support-chat|Customer support chat|chat|M|rt notify search auth|10|10|300|Visitors chat with support agents; agents handle many chats.
live-comments|Live comments on a stream|chat|M|rt events|200|2|150|Millions watching a live event post and see comments instantly.
game-chat|In-game chat|chat|M|rt presence|50|30|100|Players chat in lobbies and matches with low latency.
gmail|Email service (like Gmail)|chat|H|search files notify auth strong|30|10|50000|Send, receive, store and search email with attachments.
zoom|Video conferencing (like Zoom)|media|H|rt video presence auth global|5|1|1000|Group video calls with screen sharing and chat.
voice-call|Voice calling app|chat|M|rt presence global|5|2|500|Internet voice calls between users.
telegram-channels|Broadcast channels (like Telegram)|chat|M|rt feed notify media|50|0.1|500|Owners broadcast to millions of channel subscribers.
twitch-chat|Live stream chat (like Twitch)|chat|M|rt events|150|5|100|Chat rooms with hundreds of thousands of viewers each.
youtube|YouTube|media|H|video media search ml feed global auth|60|0.01|500000000|Upload videos, watch them in any quality, search and recommendations.
netflix|Netflix|media|H|video media ml global auth|20|0|0|Stream a catalogue of films and shows worldwide.
spotify|Spotify|media|H|media search ml global auth|100|0.5|200|Stream music, playlists and personalised mixes.
hotstar|Live cricket streaming (like Hotstar)|media|H|video media global rt|30|0|0|Stream a live match to tens of millions of viewers at once.
podcast|Podcast platform|media|M|media search feed|10|0.001|50000000|Host, publish and stream podcast episodes.
reels|Short video app (like Reels)|media|H|video media feed ml|100|0.2|20000000|Record, upload and binge short videos.
live-stream|Live streaming platform|media|H|video media rt global|40|0.01|0|Creators broadcast live; viewers watch with a few seconds of delay.
image-resizer|Image resizing service|media|M|media internal read|200|1|200000|Resize and convert images on the fly for every screen size.
shazam|Music recognition (like Shazam)|media|H|semantic search|5|0|0|Identify a song from a few seconds of audio.
audiobooks|Audiobook app|media|M|media search auth|5|0.01|100000000|Stream audiobooks and sync listening progress across devices.
radio|Online radio|media|E|media rt|10|0|0|Stream live radio stations to listeners.
uber|Uber / Ola ride hailing|geo|H|geo rt money notify presence global auth|10|60|200|Match riders with nearby drivers and track trips live.
swiggy|Food delivery (like Swiggy)|geo|H|geo rt money notify search auth|20|20|500|Order food, assign delivery partners, track orders live.
rapido|Bike taxi app|geo|M|geo rt money notify auth|10|60|200|Match riders to nearby bike captains in busy cities.
google-maps|Google Maps|geo|H|geo search read global|30|5|500|Maps, place search, directions and live traffic.
nearby|Nearby places (like Yelp)|geo|M|geo search read media|20|0.1|2000|Find restaurants and shops near you with reviews.
tinder|Dating app (like Tinder)|geo|H|geo rt ml notify media auth|100|50|100|Show nearby profiles, swipe, match and chat.
parking|Parking spot finder|geo|M|geo rt money|5|2|200|Find and book free parking spots near a destination.
fleet|Fleet tracking|geo|M|geo metrics events internal|50|8640|100|Track thousands of trucks’ GPS positions every 10 seconds.
bike-share|Bike sharing|geo|M|geo money rt auth|5|3|200|Find, unlock and pay for shared bikes nearby.
quick-commerce|10-minute grocery delivery|geo|H|geo money rt notify search book auth|20|3|500|Order groceries from dark stores and deliver in minutes.
real-estate|Property search (like 99acres)|geo|M|geo search media read|20|0.01|300000|Search homes by map, price and filters, with photos.
location-share|Live location sharing|geo|M|geo rt presence|20|1440|100|Share your live location with friends for a period of time.
web-search|Web search engine (like Google)|search|H|search crawl read global ml|20|0|0|Crawl the web, index it, and return ranked results fast.
typeahead|Search autocomplete|search|M|search read|50|0|0|Suggest completions as the user types each letter.
product-search|E-commerce product search|search|M|search read ml|40|0|0|Search millions of products with filters and ranking.
job-search|Job search (like Naukri)|search|M|search notify auth|20|0.5|3000|Post jobs, search them, and alert matching candidates.
flight-search|Flight search (like Skyscanner)|search|H|search read internal|20|0|0|Search fares across airlines quickly, with heavy caching.
code-search|Code search (like GitHub search)|search|H|search crawl|20|0|0|Search billions of lines of code by text and symbols.
log-search|Log search platform|search|H|search events internal|10|50000|500|Ingest logs from thousands of servers and search them in seconds.
people-search|People search|search|M|search graph read|20|0|0|Find people by name with ranking by connections.
semantic-docs|Semantic document search|search|M|semantic search ml|10|0.1|10000|Search company documents by meaning, not just keywords.
stripe|Payment gateway (like Stripe/Razorpay)|money|H|money strong notify ids auth internal|20|5|1000|Accept card and UPI payments for merchants, reliably and exactly once.
upi|UPI payment system|money|H|money strong rt ids notify|5|3|500|Instant bank-to-bank transfers by phone number or QR code.
wallet|Digital wallet (like Paytm)|money|H|money strong notify auth|10|3|500|Store money, pay merchants and send money to friends.
stock-exchange|Stock exchange|money|H|money strong rt events internal|100|50|100|Match buy and sell orders with microsecond latency and fairness.
broker|Stock broker app (like Zerodha)|money|H|money strong rt notify auth|200|2|300|Live prices, place orders and show portfolios.
core-banking|Core banking system|money|H|money strong auth|5|2|500|Accounts, transfers, interest and statements for a bank.
splitwise|Expense splitting (like Splitwise)|money|E|money notify auth|5|0.5|300|Track shared expenses and who owes whom.
crypto-exchange|Crypto exchange|money|H|money strong rt events auth|100|10|200|Trade cryptocurrencies with an order book and wallets.
invoicing|Invoicing and billing|money|M|money notify jobs auth|5|1|5000|Create invoices, send them and track payments.
subscriptions|Subscription billing|money|M|money jobs notify auth|2|0.1|500|Charge customers monthly, handle retries and upgrades.
fraud|Payment fraud detection|money|H|events ml analytics internal|0|100|500|Score every payment for fraud in under 100 ms.
loyalty|Loyalty points|money|M|money notify auth|5|1|200|Earn and redeem points across purchases.
expense-tracker|Personal expense tracker|money|E|money auth|5|2|200|Log expenses and see monthly summaries.
loan|Instant loan approval|money|M|money ml jobs auth|2|0.1|5000|Apply for a loan and get a decision in minutes.
ledger|Double-entry ledger service|money|H|money strong internal ids|50|20|300|Record every money movement as balanced entries, auditable forever.
bookmyshow|Movie tickets (like BookMyShow)|booking|H|book money notify read search auth|30|0.2|500|Browse shows, pick seats, and book without double-selling.
airbnb|Home stays (like Airbnb)|booking|H|book money search geo media notify auth|30|0.05|300000|Search stays, book dates, and pay hosts.
flights|Flight booking|booking|H|book money search notify auth|20|0.05|1000|Search and book airline seats with payments.
irctc|Train tickets (like IRCTC)|booking|H|book money notify auth|30|0.3|500|Book train tickets, with huge spikes when booking opens.
doctor|Doctor appointments (like Practo)|booking|M|book notify search geo auth|5|0.1|500|Find doctors and book appointment slots.
table-booking|Restaurant table booking|booking|E|book notify auth|5|0.1|300|Reserve tables at restaurants for a time slot.
flash-sale|Flash sale system|booking|H|book money notify|50|0.5|500|Sell 10,000 phones to millions of users at 12:00 sharp.
ticketmaster|Concert ticketing|booking|H|book money notify|50|0.3|500|Sell concert tickets fairly when demand far exceeds supply.
car-rental|Car rental|booking|M|book money geo search auth|5|0.05|1000|Search cars by location and dates, and book them.
desk-booking|Office desk booking|booking|E|book notify auth|5|0.2|200|Employees book desks and meeting rooms.
amazon|E-commerce store (like Amazon)|booking|H|book money search media ml notify auth|60|0.2|1000|Catalogue, cart, checkout, payments and order tracking.
cafe-ordering|Cafe table ordering by QR|booking|E|money notify rt|10|1|500|Customers scan a QR code, order and pay; the kitchen sees orders live.
grocery|Online grocery store|booking|M|book money search notify auth|20|0.3|500|Order groceries with delivery slots and live stock.
pos|Restaurant POS system|booking|M|money rt internal auth|50|20|300|Take orders, print kitchen tickets and bill at many outlets.
view-counter|YouTube view counter|counters|H|events analytics read|200|50|50|Count billions of video views accurately enough, fast.
ad-clicks|Ad click aggregator|counters|H|events analytics money internal|0|200|200|Count ad clicks per campaign for billing and dashboards.
trending|Top-K trending topics|counters|H|events analytics read|50|20|100|Find the most mentioned hashtags in the last hour.
leaderboard|Game leaderboard|counters|M|leader read rt|50|10|50|Rank millions of players by score in real time.
monitoring|Metrics monitoring (like Datadog)|counters|H|metrics events internal notify|10|86400|50|Collect metrics from servers, store them, chart and alert.
web-analytics|Web analytics (like Google Analytics)|counters|H|events analytics|5|100|300|Track page views and show traffic reports.
likes|Likes counter|counters|M|events read|100|10|50|Count likes on posts at very high write rates.
ab-testing|A/B testing platform|counters|M|events analytics internal|100|10|200|Assign users to experiments and measure results.
live-score|Live cricket score|counters|M|rt read global|100|0|0|Push ball-by-ball scores to millions of fans.
voting|Live voting / polls|counters|M|events rt|20|1|50|Run live polls during TV shows with millions of votes.
dashboard|Real-time business dashboard|counters|M|events analytics rt internal|20|100|200|Show orders and revenue per minute to managers.
google-docs|Google Docs|collab|H|collab rt presence files auth|50|200|50|Many people edit the same document at once.
figma|Design tool (like Figma)|collab|H|collab rt presence media auth|50|300|100|Real-time collaborative design canvas.
notion|Notes workspace (like Notion)|collab|M|collab rt search files auth|30|50|200|Pages, databases and real-time editing for teams.
whiteboard|Online whiteboard (like Miro)|collab|M|collab rt presence auth|20|100|100|Teams draw and move sticky notes together live.
calendar|Shared calendar|collab|M|notify jobs auth|10|1|500|Schedule events, invite people and send reminders.
trello|Kanban boards (like Trello)|collab|E|rt auth|20|5|300|Boards, lists and cards that update live for a team.
replit|Online code editor|collab|H|collab rt jobs auth|20|200|100|Write, run and share code in the browser with collaborators.
jira|Issue tracker (like Jira)|collab|M|search notify auth|30|3|2000|Track issues with workflows, search and notifications.
dropbox|Dropbox|files|H|files media notify auth global|20|5|5000000|Sync files across devices and share them.
google-drive|Google Drive|files|H|files media search collab auth|20|3|3000000|Store, organise, search and share files.
photo-backup|Photo backup (like Google Photos)|files|H|files media ml search auth|10|10|3000000|Back up every photo and search them by what’s in them.
wetransfer|Large file transfer|files|M|files media notify|2|0.1|1000000000|Send files up to many GB with a download link.
github|Code hosting (like GitHub)|files|H|files search notify jobs auth|50|5|50000|Host Git repositories, pull requests and CI.
docusign|E-signatures (like DocuSign)|files|M|files notify strong auth|2|0.5|500000|Send documents for signing with a legal audit trail.
notes|Notes app (like Evernote)|files|M|files search auth|10|5|5000|Take notes that sync across devices, with search.
object-store|Object storage (like S3)|infra|H|files internal strong|1000|100|1000000|Store and serve trillions of objects durably.
notifications|Notification system|notify|M|notify jobs internal|0|10|500|Send push, email and SMS notifications for many services.
email-campaigns|Email marketing (like Mailchimp)|notify|M|notify jobs analytics auth|1|0.1|50000|Send campaigns to millions of subscribers and track opens.
otp|OTP / SMS verification|notify|E|notify internal|0|2|200|Send one-time passwords by SMS and verify them.
reminders|Reminders app|notify|E|notify jobs auth|3|1|200|Users set reminders; the app notifies them on time.
pagerduty|On-call alerting (like PagerDuty)|notify|M|notify strong internal|10|5|500|Route alerts to on-call engineers and escalate if unanswered.
newsletter|Newsletter platform|notify|E|notify jobs|1|0.01|50000|Writers send newsletters to subscribers.
webhooks|Webhook delivery service|notify|M|notify jobs internal|0|50|2000|Deliver events to customers’ URLs with retries.
cron|Distributed job scheduler (cron)|jobs|M|jobs internal strong|0|10|500|Run millions of scheduled jobs on time, exactly once.
task-queue|Task queue (like Celery)|jobs|M|jobs internal|0|100|1000|Run background tasks reliably across many workers.
ci-cd|CI/CD system|jobs|H|jobs files notify internal|10|5|50000|Build, test and deploy code on every commit.
workflow|Workflow engine (like Airflow)|jobs|M|jobs internal strong|5|5|2000|Run multi-step data workflows with dependencies and retries.
video-pipeline|Video processing pipeline|jobs|H|video media jobs internal|0|1|500000000|Transcode uploaded videos into many formats.
reports|Report generator|jobs|E|jobs files notify|2|0.1|1000000|Generate PDF reports on demand and on a schedule.
payroll|Payroll processing|jobs|M|jobs money strong|1|0.05|1000|Run monthly payroll for thousands of companies.
deploys|Deployment system|jobs|H|jobs strong internal notify|5|1|5000|Roll out code to thousands of servers safely.
backup-service|Backup service|jobs|M|jobs files internal strong|1|1|100000000|Back up databases and files on schedule and restore them.
rate-limiter|Rate limiter service|infra|M|internal read|1000|1000|50|Limit requests per user or API key across a fleet of servers.
kv-store|Distributed key-value store|infra|H|internal strong|1000|300|1000|A Dynamo-style store that never stops accepting writes.
cache-service|Distributed cache (like Redis Cluster)|infra|H|internal read|2000|200|1000|A sharded in-memory cache shared by many services.
message-queue|Message queue (like Kafka)|infra|H|internal events strong|0|1000|1000|A durable, partitioned log that handles millions of messages a second.
id-generator|Unique ID generator|infra|M|internal ids|0|1000|8|Generate unique, time-sortable IDs across data centres.
load-balancer|Load balancer|infra|H|internal read|1000|0|0|Spread traffic across servers with health checks.
api-gateway|API gateway|infra|M|internal read auth|1000|0|0|One entry point for many services with auth and limits.
service-registry|Service discovery|infra|M|internal strong|100|1|500|Let services find healthy instances of each other.
lock-service|Distributed lock service|infra|H|internal strong|100|100|100|Grant locks and leases safely across machines.
cdn-design|Content delivery network|infra|H|internal media global read|10000|0|0|Cache and serve content from edges near users worldwide.
dns-design|DNS service|infra|H|internal read global|1000|0|0|Answer domain lookups worldwide in milliseconds.
tsdb-design|Time-series database|infra|H|internal metrics events|100|100000|20|Store and query billions of metric points.
feature-flags|Feature flag service|infra|M|internal read rt|1000|0.01|500|Toggle features for users instantly without deploys.
search-engine-infra|Search engine infrastructure|infra|H|internal search|500|50|2000|A distributed full-text index with sharding and replicas.
crawler|Web crawler|pipeline|H|crawl jobs files internal|0|1000|100000|Crawl billions of pages politely and store them.
log-pipeline|Log collection pipeline|pipeline|H|events internal search|0|50000|300|Ship logs from every server to storage and search.
etl|ETL and data warehouse|pipeline|M|analytics jobs internal|10|100|1000|Load data from many systems into a warehouse nightly.
data-lake|Data lake|pipeline|H|analytics files internal|10|1000|1000|Store all raw company data cheaply for analysis.
clickstream|Clickstream pipeline|pipeline|H|events analytics internal|0|200|300|Capture every user click and make it queryable within minutes.
price-tracker|Price tracker|pipeline|M|crawl jobs notify|5|0.1|500|Track product prices on many sites and alert on drops.
news-aggregator|News aggregator (like Google News)|pipeline|M|crawl search ml read|20|0|0|Collect articles from thousands of sources and group them by story.
netflix-recs|Movie recommendations|ai|H|ml analytics read|20|5|100|Recommend what each user should watch next.
for-you|Short video ranking (For You)|ai|H|ml events read feed|150|100|100|Rank videos for each user in real time from watch signals.
amazon-recs|“Customers also bought”|ai|M|ml analytics read|50|1|100|Recommend related products on every product page.
chatgpt|AI chat assistant (like ChatGPT)|ai|H|ml semantic rt auth|20|20|2000|Chat with a large language model, streaming answers token by token.
image-search|Reverse image search|ai|H|semantic search media|5|0.1|300000|Upload a photo to find visually similar images.
spam-filter|Spam filter|ai|M|ml events internal|0|50|2000|Classify every incoming message as spam or not in real time.
moderation|Content moderation|ai|H|ml jobs media events|0|5|200000|Check posts, images and videos for harmful content.
code-assistant|AI code assistant|ai|H|ml semantic rt auth|100|50|500|Suggest code completions within a few hundred milliseconds.
music-recs|Music recommendations|ai|M|ml analytics read|30|20|100|Build personalised playlists from listening history.
leetcode|Online judge (like LeetCode)|jobs|M|jobs auth read|20|5|5000|Submit code, run it safely against tests, and rank submissions.
online-exam|Online exam platform|booking|M|strong rt auth|5|50|500|Thousands take a timed exam at once; answers must never be lost.
udemy|Online courses (like Udemy)|media|M|video media money search auth|10|0.01|500000000|Sell video courses and track learner progress.
live-quiz|Live quiz game (like HQ Trivia)|counters|H|rt events global|30|20|50|Millions answer the same question within 10 seconds.
game-backend|Multiplayer game backend|chat|H|rt presence leader global auth|100|500|100|Match players and sync game state in real time.
chess|Online chess (like chess.com)|chat|M|rt presence leader auth|50|100|100|Play live chess games with ratings and matchmaking.
smart-home|Smart home platform|geo|M|metrics rt notify internal|20|8640|100|Millions of devices report state and receive commands.
iot-telemetry|IoT telemetry ingestion|pipeline|H|metrics events internal|0|86400|100|Ingest sensor readings from millions of devices.
hospital|Hospital management system|booking|M|book strong auth search|20|5|2000|Patients, appointments, records and billing for hospitals.
lms|School learning platform|collab|M|media rt notify auth|20|5|10000|Classes, assignments, grades and live lessons.
food-reviews|Food review app (like Zomato reviews)|feed|M|read media search geo auth|30|0.1|200000|Read and write restaurant reviews with photos.
coupons|Coupon and offers engine|money|M|money read strong|50|1|200|Validate and apply coupons at checkout without overuse.
inventory|Warehouse inventory system|booking|M|book strong internal|50|20|300|Track stock across warehouses as orders reserve items.
shopping-cart|Shopping cart service|booking|M|read auth|30|5|500|Keep carts across devices and survive traffic peaks.
url-health|Website uptime monitor|jobs|E|jobs notify metrics|0|1440|100|Ping thousands of websites every minute and alert on downtime.
translation|Translation service|ai|M|ml read internal|50|0|0|Translate text between languages at scale.
captcha|CAPTCHA service|infra|M|internal read ml|100|0|0|Tell humans from bots on login and signup forms.
todo|To-do list app|lookup|E|auth|10|2|300|Create, complete and sync tasks across devices.
bookmarks|Bookmark manager|lookup|E|search auth|10|0.5|500|Save links with tags and search them later.
event-rsvp|Event invitations and RSVP|booking|E|notify auth|5|0.5|300|Create events, invite guests and track RSVPs.
recipes|Recipe sharing app|feed|E|read media search auth|20|0.05|200000|Share recipes with photos and search by ingredient.
hit-counter|Website hit counter|counters|E|events read|50|50|20|Count page visits for thousands of small websites.
gym-booking|Gym class booking|booking|E|book notify auth|5|0.2|200|Members book limited spots in fitness classes.
feedback-form|Feedback form service|lookup|E|notify|1|0.5|2000|Collect form responses and email them to the owner.
crm|CRM for small businesses|lookup|M|search notify auth|30|5|2000|Track customers, deals and follow-ups.
chat-ordering|WhatsApp ordering bot for restaurants|chat|M|rt notify money|10|5|300|Customers order by chatting; the restaurant confirms and gets paid.
tickets|Support ticket system|collab|E|search notify auth|10|1|2000|Raise tickets, assign agents and track their status.
`;
window.HLD_TOPICS=(window.HLD_TOPICS||[]).concat([
{id:'tradeoffs',nw:1,cat:'Foundations',t:'The trade-offs every design is made of',sum:'The pairs of choices interviewers expect you to name and justify.',
def:`System design has almost no right answers, only trade-offs. A strong answer names the choice, says what each side costs, and picks one <b>for this system’s requirements</b>. These pairs come up in nearly every interview.`,
ex:`For a bank balance you choose strong consistency and accept slower writes. For a like counter you choose eventual consistency and accept a count that lags by a second. Same question (“how consistent?”), opposite answers, both correct for their system.`,
body:`<h4>The pairs to know</h4><ul>
<li><b>Vertical vs horizontal scaling</b>: one bigger machine (simple, has a ceiling and a single point of failure) vs many machines (no ceiling, but needs load balancing, statelessness and data partitioning).</li>
<li><b>Strong vs eventual consistency</b>: readers always see the latest write (coordination, higher latency, lower availability during partitions) vs readers may briefly see old data (fast, available).</li>
<li><b>Latency vs throughput</b>: batching raises throughput but makes each item wait; sending each item immediately lowers latency but costs more per item.</li>
<li><b>Stateful vs stateless services</b>: stateless servers keep nothing between requests, so any server can take any request and scaling is trivial. State goes to a database or cache. Stateful servers (WebSocket gateways, game servers) need sticky routing and careful failover.</li>
<li><b>Push vs pull</b>: the server pushes updates (low latency, but must track subscribers and can overwhelm slow clients) vs clients pull (simple, client controls pace, but wasted polls and staleness). Feeds mix both: push for normal users, pull for celebrities.</li>
<li><b>Synchronous vs asynchronous</b>: a call that waits for an answer (simple, but failures and latency chain together) vs a message on a queue (decoupled, absorbs spikes, but eventual and harder to debug).</li>
<li><b>SQL vs NoSQL</b>: joins, transactions and flexible queries vs built-in horizontal scale and predictable access by key.</li>
<li><b>Normalised vs denormalised</b>: one copy of each fact (easy writes) vs copies shaped for reads (fast reads, harder writes).</li>
<li><b>Read-through/write-through vs cache-aside</b>: the cache owns loading and writing (simpler app code, cache becomes critical) vs the app manages the cache (flexible, more code).</li>
<li><b>Batch vs stream</b>: process big chunks on a schedule (cheap, simple, hours old) vs process each event as it arrives (seconds old, more complex).</li>
<li><b>REST vs RPC</b>: resources and HTTP verbs, cache-friendly and public-API friendly vs actions with generated clients, fast and typed, best inside your own network.</li>
<li><b>Long polling vs WebSockets</b>: works through any proxy and is simple vs a true two-way channel with lower overhead, but long-lived connections to manage.</li>
<li><b>Monolith vs microservices</b>: one deployable (fast to build, hard to scale teams) vs many services (independent scaling and deploys, but network calls, distributed data and ops cost).</li>
<li><b>Build vs buy</b>: managed services cost money but save months of operations work.</li>
<li><b>Cost vs everything else</b>: every extra nine of availability, region and replica multiplies cost.</li></ul>
<h4>How to talk about a trade-off</h4><ol><li>Name both options.</li><li>Tie the choice to a requirement you wrote down (“reads are 100× writes”, “money can’t be lost”).</li><li>Say what you give up and how you’ll soften it (“feeds may be 5 seconds stale; users won’t notice”).</li><li>Say when you’d revisit it (“if writes grow 10×, I’d shard”).</li></ol>`,
pit:[`Picking a technology before stating the requirement that justifies it.`,`Presenting one option as strictly better. Interviewers hear that as not knowing the cost.`,`Choosing strong consistency everywhere “to be safe”, which quietly kills latency and availability.`],
say:`“This is a trade-off between freshness and speed. Since the requirement says a few seconds of staleness is fine for the feed, I’ll take eventual consistency and get cheap, fast reads.”`,
links:[[`Awesome System Design Resources: trade-offs section`,`https://github.com/ashishps1/awesome-system-design-resources`],[`System Design Primer: performance, latency and availability`,`https://github.com/donnemartin/system-design-primer`]]},

{id:'concurrency',nw:1,cat:'Foundations',t:'Concurrency, parallelism, processes and threads',sum:'How one machine does many things at once, and why it shapes server design.',
def:`<b>Concurrency</b> is dealing with many tasks at once by switching between them. <b>Parallelism</b> is doing several tasks at the same instant on several CPU cores. A <b>process</b> has its own memory; <b>threads</b> share one process’s memory. An <b>event loop</b> handles many waiting tasks on one thread with non-blocking I/O.`,
ex:`A Node.js server handles 10,000 open connections on one thread: while one request waits for the database, the event loop serves others. A Java Spring server uses a pool of 200 threads, each blocked on its own request. Both are concurrent; only multiple cores make either parallel.`,
body:`<h4>Process vs thread</h4><ul><li><b>Process</b>: separate memory space, crashes are isolated, communication via pipes, sockets or shared memory. Heavier to create and switch.</li><li><b>Thread</b>: shares memory with its process, cheap to create, fast to communicate, but shared memory needs locks and one bad thread can crash all.</li><li><b>Context switch</b>: saving one task’s CPU state and loading another’s costs microseconds; thousands of OS threads spend real time switching.</li></ul>
<h4>Server models</h4><ul><li><b>Thread per request</b> (classic Java, Tomcat): simple blocking code; limited by memory per thread (~1 MB stack) and switching cost.</li><li><b>Event loop</b> (Node.js, Nginx, Netty): one thread per core, non-blocking I/O via epoll/kqueue. Handles huge numbers of idle connections. A CPU-heavy task blocks everyone, so move it to a worker thread or another service.</li><li><b>Lightweight threads</b> (Java virtual threads, Go goroutines, Kotlin coroutines): write blocking-style code, the runtime multiplexes millions of them onto a few OS threads.</li><li><b>Process per core</b> (Node cluster, PM2, Gunicorn): run N copies of the app to use N cores.</li></ul>
<h4>Classic hazards</h4><ul><li><b>Race condition</b>: two threads read-modify-write the same value; one update is lost. Fix with locks, atomic operations or by not sharing.</li><li><b>Deadlock</b>: A holds lock 1 and waits for 2; B holds 2 and waits for 1. Fix by always taking locks in the same order, or with timeouts.</li><li><b>Starvation and priority inversion</b>: a task never gets the resource it needs.</li></ul>
<h4>Why it matters in HLD</h4><ul><li>It explains capacity numbers: one event-loop WebSocket server can hold ~100,000 idle connections; a thread-per-connection server can’t.</li><li>The same hazards reappear across machines (lost updates, deadlocks) and get distributed fixes: optimistic locking, distributed locks, idempotency.</li><li>Blocking vs non-blocking queues, producer–consumer and thread pools are the in-process versions of message queues and worker fleets.</li></ul>`,
pit:[`Saying Node.js is “single-threaded so it can’t scale” — it scales I/O well and uses multiple processes for cores.`,`Doing CPU-heavy work (image resize, crypto) on the event loop.`,`Confusing concurrency (structure) with parallelism (execution).`],
say:`“The gateway is I/O-bound with mostly idle connections, so an event-loop server holds ~100K connections per box. CPU-heavy work goes to a separate worker pool.”`,
links:[[`Node.js: the event loop`,`https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick`],[`Concurrency vs parallelism (Wikipedia: Concurrent computing)`,`https://en.wikipedia.org/wiki/Concurrent_computing`]]},

{id:'net-basics',nw:1,cat:'Networking',t:'OSI model, IP addresses, NAT and ports',sum:'The layers a request travels through, and how machines are addressed.',
def:`The <b>OSI model</b> splits networking into 7 layers, each relying on the one below. In practice you need four: <b>application</b> (HTTP, DNS), <b>transport</b> (TCP, UDP), <b>network</b> (IP addresses and routing) and <b>link</b> (Ethernet, Wi-Fi). An <b>IP address</b> identifies a machine; a <b>port</b> identifies a program on it.`,
ex:`Your phone (private IP 192.168.1.5) opens a page. The home router uses NAT to rewrite the source to its single public IP, remembers the mapping, and forwards replies back to your phone on port 52314.`,
body:`<h4>The 7 layers, and what lives where</h4><ol><li><b>Physical</b>: cables, radio signals.</li><li><b>Data link</b>: frames and MAC addresses inside one local network (Ethernet, Wi-Fi, switches).</li><li><b>Network</b>: IP addresses and routing between networks (routers).</li><li><b>Transport</b>: TCP (reliable, ordered) or UDP (fast, best-effort); ports.</li><li><b>Session</b>, 6. <b>Presentation</b>: connections, encoding and encryption. In practice TLS covers these.</li><li value="7"><b>Application</b>: HTTP, DNS, SMTP, gRPC.</li></ol>
<p>Why it matters: a <b>layer-4 load balancer</b> sees only IPs and ports (fast, protocol-agnostic); a <b>layer-7</b> one reads HTTP paths, headers and cookies (smart routing, TLS termination).</p>
<h4>IP addresses</h4><ul><li><b>IPv4</b>: 32 bits, ~4.3 billion addresses, written 203.0.113.10. Exhausted, hence NAT.</li><li><b>IPv6</b>: 128 bits, written 2001:db8::1. Effectively unlimited; no NAT needed.</li><li><b>Public vs private</b>: private ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) are reused inside every network and not routable on the internet.</li><li><b>Static vs dynamic</b>: servers get fixed addresses; home devices get leased ones via DHCP.</li><li><b>CIDR</b>: 10.0.0.0/16 means the first 16 bits are fixed, so 65,536 addresses. Cloud VPCs and subnets are sized this way.</li></ul>
<h4>NAT</h4><p>Network address translation lets many private machines share one public IP. The router rewrites addresses and keeps a table of active connections. Consequences: devices behind NAT can’t easily accept incoming connections, which is why video calls need STUN/TURN servers and why servers push to phones over connections the phone opened.</p>
<h4>Ways to send</h4><ul><li><b>Unicast</b>: one sender to one receiver (normal traffic).</li><li><b>Broadcast</b>: to everyone on the local network (DHCP, ARP).</li><li><b>Multicast</b>: to a subscribed group (stock market feeds, IPTV inside a network).</li><li><b>Anycast</b>: many servers share one IP; routing sends you to the nearest. How CDNs and public DNS (1.1.1.1, 8.8.8.8) work.</li></ul>
<h4>Ports worth knowing</h4><p>22 SSH, 25/587 SMTP, 53 DNS, 80 HTTP, 443 HTTPS, 5432 PostgreSQL, 3306 MySQL, 6379 Redis, 9092 Kafka, 27017 MongoDB.</p>`,
pit:[`Confusing layer-4 and layer-7 load balancing.`,`Forgetting that phones behind NAT can’t be connected to directly, so push needs a persistent connection or a platform push service.`],
say:`“The edge uses anycast so users hit the nearest PoP. Behind it, an L7 load balancer terminates TLS and routes by path.”`,
links:[[`OSI model (Wikipedia)`,`https://en.wikipedia.org/wiki/OSI_model`],[`Network address translation (Wikipedia)`,`https://en.wikipedia.org/wiki/Network_address_translation`],[`Anycast (Wikipedia)`,`https://en.wikipedia.org/wiki/Anycast`]]},

{id:'url-journey',nw:1,cat:'Networking',t:'What happens when you type a URL',sum:'The classic question that tests the whole stack, from DNS to pixels.',
def:`Opening <code>https://shop.example.com/cart</code> triggers a chain: URL parsing, caches, DNS lookup, TCP and TLS handshakes, an HTTP request through CDNs and load balancers to an application, a response, and finally rendering in the browser.`,
ex:`The first visit to a site in India hosted in the US might take ~1.5 s: 100 ms DNS, 250 ms TCP + TLS, 300 ms server round trip, then rendering. The second visit takes ~200 ms because DNS, connections and static files are cached.`,
body:`<h4>Step by step</h4><ol>
<li><b>Parse the URL</b>: scheme (https), host (shop.example.com), port (443 by default), path (/cart), query and fragment. Check HSTS: if the site demands HTTPS, never try HTTP.</li>
<li><b>Caches first</b>: the browser checks its HTTP cache and service worker. A fresh cached response skips the network entirely.</li>
<li><b>DNS</b>: browser cache → OS cache → the recursive resolver (ISP, 1.1.1.1) → root → .com TLD → the domain’s authoritative server. The answer (often a CDN address) is cached for its TTL.</li>
<li><b>TCP handshake</b>: SYN, SYN-ACK, ACK (1 round trip). With HTTP/3 this is QUIC over UDP instead.</li>
<li><b>TLS handshake</b>: agree on keys, check the certificate chain against trusted roots (1 round trip in TLS 1.3, 0 on resumption).</li>
<li><b>HTTP request</b>: GET /cart with headers (cookies, accept-encoding). It reaches the CDN edge first; a cache hit returns immediately.</li>
<li><b>Origin path</b>: CDN → WAF → load balancer → API gateway (auth, rate limit) → application server → cache/database → response.</li>
<li><b>Response</b>: status code, headers (Cache-Control, Set-Cookie), compressed body.</li>
<li><b>Rendering</b>: parse HTML into the DOM, CSS into the CSSOM, combine into the render tree, layout (positions and sizes), paint, composite. Scripts can block parsing unless deferred.</li>
<li><b>Sub-resources</b>: CSS, JS, images and fonts, mostly from the CDN, over the same HTTP/2 or HTTP/3 connection.</li></ol>
<h4>Where to speed it up</h4><ul><li>DNS: long TTLs, a fast DNS provider, <code>dns-prefetch</code>.</li><li>Connections: HTTP/2 or 3, keep-alive, TLS 1.3, <code>preconnect</code>.</li><li>Distance: CDN for static and cacheable dynamic content; edge regions.</li><li>Payload: compression (Brotli), image formats (WebP/AVIF), code splitting.</li><li>Server: caching, fewer round trips to the database.</li></ul>`,
pit:[`Skipping TLS or the CDN in the answer.`,`Saying DNS is asked “to the root” for every request; caching at every level means it rarely is.`,`Forgetting rendering; for a front-end-heavy role, it’s half the question.`],
say:`“After DNS returns a CDN address, the browser does a TCP and TLS handshake, sends the request to the nearest edge, and on a miss it travels through the WAF, load balancer and gateway to the app.”`,
links:[[`MDN: How browsers work`,`https://developer.mozilla.org/en-US/docs/Web/Performance/How_browsers_work`],[`What happens when… (GitHub)`,`https://github.com/alex/what-happens-when`]]},

{id:'api-design',nw:1,cat:'Networking',t:'API design in depth: pagination, versioning, errors and webhooks',sum:'The details that separate a usable API from a fragile one.',
def:`Good API design makes the common case easy and the dangerous case safe. The essentials: resource-oriented URLs, correct methods and status codes, cursor pagination, versioning, idempotency keys for writes that move money or create things, consistent errors, rate-limit signals and <b>webhooks</b> for telling clients about events.`,
ex:`A payments API: <code>POST /v1/payments</code> with an <code>Idempotency-Key</code> header. A retried request returns the original result instead of charging twice. When the payment settles, the API calls the merchant’s webhook URL with a signed event.`,
body:`<h4>Methods and idempotency</h4><ul><li><b>GET</b> reads (safe, cacheable). <b>PUT</b> replaces (idempotent). <b>PATCH</b> partially updates. <b>DELETE</b> removes (idempotent). <b>POST</b> creates or triggers actions (not idempotent unless you add a key).</li><li><b>Idempotency key</b>: the client sends a unique key; the server stores key → response for ~24 hours and returns the stored response on retries.</li></ul>
<h4>Status codes that matter</h4><ul><li>200 OK, 201 Created, 202 Accepted (work queued), 204 No Content.</li><li>400 bad input, 401 not authenticated, 403 not allowed, 404 not found, 409 conflict (version mismatch), 422 validation failed, 429 too many requests.</li><li>500 server bug, 502/504 upstream failed or timed out, 503 overloaded or down (send Retry-After).</li></ul>
<h4>Pagination</h4><ul><li><b>Offset</b> (<code>?page=5&size=20</code>): simple, but slow on deep pages (the DB skips rows) and items shift when new ones arrive.</li><li><b>Cursor / keyset</b> (<code>?after=post_9812&limit=20</code>): uses an index (<code>WHERE id &lt; 9812 ORDER BY id DESC</code>); stable and fast at any depth. The default for feeds.</li></ul>
<h4>Versioning and evolution</h4><ul><li>URL (<code>/v1/</code>) or header versioning. Prefer additive changes: new optional fields never break clients.</li><li>Never rename or remove a field in place; deprecate, announce, then remove in a new version.</li><li>Mobile apps stay old for years, so plan to support old versions.</li></ul>
<h4>Errors and limits</h4><ul><li>One error shape everywhere: <code>{code, message, details, request_id}</code>.</li><li>Rate-limit headers: limit, remaining, reset; 429 with Retry-After.</li><li>Timeouts and size limits documented; large uploads via pre-signed URLs straight to object storage.</li></ul>
<h4>Webhooks</h4><ul><li>The provider POSTs an event to the client’s URL when something happens, instead of the client polling.</li><li><b>Sign</b> every payload (HMAC with a shared secret plus a timestamp) so receivers can verify it and reject replays.</li><li>Deliver <b>at least once</b> with exponential backoff retries; receivers must be idempotent (dedupe by event ID).</li><li>Receivers should answer 2xx fast and process asynchronously.</li><li>Offer an events API so clients can catch up on anything missed.</li></ul>
<h4>Security checklist</h4><p>HTTPS only, authentication on every call (OAuth tokens or API keys), authorisation per resource (check that the user owns order 42), input validation, no secrets in URLs, least-privilege scopes.</p>`,
pit:[`Offset pagination on a large, fast-changing feed.`,`Non-idempotent payment creation.`,`Returning 200 with an error message inside.`,`Unsigned webhooks that anyone can forge.`],
say:`“Create-payment takes an idempotency key, lists use cursor pagination, and merchants get signed, retried webhooks, deduplicated by event ID.”`,
links:[[`Stripe: designing robust APIs with idempotency`,`https://stripe.com/blog/idempotency`],[`Google API design guide (AIP)`,`https://google.aip.dev/`],[`Microsoft REST API guidelines`,`https://github.com/microsoft/api-guidelines`]]},

{id:'db-scaling',nw:1,cat:'Data',t:'Scaling a relational database, step by step',sum:'The order to try things in before (and after) you shard.',
def:`Scaling a SQL database is a ladder. Each rung is cheaper and less risky than the next: fix queries, add indexes and pooling, cache, add read replicas, split by function (<b>federation</b>), split tables vertically, and only then <b>shard</b> horizontally.`,
ex:`An e-commerce site’s PostgreSQL hits 90% CPU. Adding two missing indexes drops it to 40%. A year later, read replicas take the product-page reads. Two years later, orders move to their own database (federation). Sharding is never needed.`,
body:`<h4>The ladder</h4><ol>
<li><b>Tune queries</b>: read EXPLAIN plans, add the right (composite, covering) indexes, avoid <code>SELECT *</code>, fix the <b>N+1 query problem</b> (loading 100 orders, then 100 separate queries for their items; batch with one <code>IN</code> query or a join).</li>
<li><b>Connection pooling</b>: each Postgres connection costs memory; thousands of app instances need a pooler (PgBouncer, RDS Proxy) or the DB runs out of connections before CPU.</li>
<li><b>Scale up</b>: more CPU, RAM (so the working set fits in memory) and faster disks. Surprisingly far: one big box handles tens of thousands of queries per second.</li>
<li><b>Cache</b>: Redis in front of hot reads; precomputed counters.</li>
<li><b>Read replicas</b>: send reads to followers. Watch <b>replication lag</b>: after a user writes, read their own data from the leader for a few seconds (read-your-writes).</li>
<li><b>Materialised views and summary tables</b>: precompute expensive aggregates on a schedule or with triggers.</li>
<li><b>Federation (functional partitioning)</b>: separate databases for users, orders, products. Less load and smaller indexes per database, but no joins across them.</li>
<li><b>Vertical partitioning</b>: move rarely-used or large columns (blobs, profile text) to a separate table or store.</li>
<li><b>Archive cold data</b>: move old rows to cheaper storage; partition tables by month so old partitions drop instantly.</li>
<li><b>Horizontal sharding</b>: split rows across databases by a key. Unlimited scale, but cross-shard queries, transactions and resharding are hard. See Sharding.</li>
<li><b>Distributed SQL</b>: CockroachDB, Spanner, YugabyteDB, Vitess handle sharding for you at some latency and cost.</li></ol>
<h4>Signs you’ve hit each limit</h4><ul><li>High CPU with slow queries → indexes and query fixes.</li><li>“Too many connections” → pooling.</li><li>Read load far above write load → cache and replicas.</li><li>Write throughput or data size beyond one machine → sharding.</li></ul>`,
pit:[`Jumping to sharding before indexes, caching and replicas.`,`Reading from a replica right after a write and showing users stale data.`,`Hundreds of app servers each opening 50 connections with no pooler.`],
say:`“Writes are only ~500/sec, so one primary is enough. I’ll add read replicas and a cache for the 50:1 read load, and shard only if writes grow 20×.”`,
links:[[`System Design Primer: RDBMS scaling (federation, sharding, denormalisation, SQL tuning)`,`https://github.com/donnemartin/system-design-primer#relational-database-management-system-rdbms`],[`PostgreSQL: using EXPLAIN`,`https://www.postgresql.org/docs/current/using-explain.html`],[`Figma: how the databases team scaled Postgres`,`https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/`]]},

{id:'normalization',nw:1,cat:'Data',t:'Normalisation, normal forms and ACID vs BASE',sum:'Storing each fact once, and when to deliberately break the rule.',
def:`<b>Normalisation</b> organises tables so each fact is stored once, which prevents update, insert and delete <b>anomalies</b>. The <b>normal forms</b> (1NF, 2NF, 3NF, BCNF) are increasingly strict rules. <b>ACID</b> describes traditional transactional guarantees; <b>BASE</b> (basically available, soft state, eventually consistent) describes the looser model many NoSQL systems choose to scale.`,
ex:`If every order row stores the customer’s address, changing an address means updating thousands of rows, and missing one leaves orders disagreeing (an update anomaly). Normalised, the address lives once in a customers table and orders reference customer_id.`,
body:`<h4>Keys and dependencies</h4><ul><li><b>Primary key</b>: uniquely identifies a row. <b>Foreign key</b>: references another table’s key. <b>Composite key</b>: several columns together.</li><li><b>Functional dependency</b>: A → B means A determines B (customer_id → customer_name).</li></ul>
<h4>Normal forms</h4><ul><li><b>1NF</b>: atomic values, no repeating groups (not “phone1, phone2, phone3” columns or comma-separated lists).</li><li><b>2NF</b>: 1NF, and every non-key column depends on the whole key (no partial dependency on part of a composite key).</li><li><b>3NF</b>: 2NF, and no non-key column depends on another non-key column (no transitive dependency: zip → city belongs in its own table).</li><li><b>BCNF</b>: every determinant is a candidate key. Most real schemas stop at 3NF.</li></ul>
<h4>Anomalies normalisation prevents</h4><ul><li><b>Update</b>: the same fact in many places gets out of sync.</li><li><b>Insert</b>: can’t record a fact without an unrelated one (can’t add a course until a student enrols).</li><li><b>Delete</b>: deleting one thing loses another (deleting the last order loses the customer).</li></ul>
<h4>Denormalisation</h4><p>Deliberately duplicating data to make reads faster: storing like_count on posts, author_name on comments, or a whole precomputed feed. Do it when reads vastly outnumber writes, when joins become the bottleneck, or when the store has no joins (most NoSQL). Keep copies in sync with events and accept brief staleness.</p>
<h4>ACID vs BASE</h4><ul><li><b>ACID</b>: atomicity, consistency, isolation, durability. Right for money, inventory, bookings.</li><li><b>BASE</b>: stays available during failures, state may change without input as replicas converge, eventually consistent. Right for feeds, likes, analytics, carts.</li><li>Many systems mix both: ACID for orders and payments, BASE for recommendations and counters.</li></ul>`,
pit:[`Denormalising before there’s a measured read problem.`,`Normalising an analytics warehouse; star schemas are intentionally denormalised.`,`Calling an eventually consistent store “ACID” because it has single-row atomicity.`],
say:`“The core order data is normalised to 3NF in Postgres. For the product page, I denormalise into a read model so one lookup serves the page.”`,
links:[[`Database normalization (Wikipedia)`,`https://en.wikipedia.org/wiki/Database_normalization`],[`Karan Pratap Singh: normalization and ACID vs BASE`,`https://github.com/karanpratapsingh/system-design`]]},

{id:'locking',nw:1,cat:'Data',t:'Locking, MVCC and concurrency control',sum:'How databases stop simultaneous updates from corrupting data.',
def:`When two transactions touch the same data at once, the database needs <b>concurrency control</b>. <b>Pessimistic locking</b> locks data before using it. <b>Optimistic locking</b> checks at commit time that nobody else changed it. <b>MVCC</b> (multi-version concurrency control) keeps several versions of each row so readers never block writers.`,
ex:`Two agents book the last hotel room at the same moment. With <code>SELECT … FOR UPDATE</code>, the second waits and then sees the room is gone. With a version column, the second update finds version 7 already became 8, updates 0 rows, and tells the user to retry.`,
body:`<h4>Pessimistic locking</h4><ul><li><b>Shared (read) locks</b> allow many readers; <b>exclusive (write) locks</b> allow one writer and no readers.</li><li>Row-level locks via <code>SELECT … FOR UPDATE</code>; table locks for schema changes.</li><li><code>FOR UPDATE SKIP LOCKED</code> lets many workers pull different jobs from a table without blocking each other, which turns Postgres into a simple job queue.</li><li>Best when conflicts are frequent (hot inventory, seat booking). Cost: waiting, and deadlocks.</li></ul>
<h4>Optimistic locking</h4><ul><li>Each row has a <code>version</code> (or updated_at). Update with <code>WHERE id=42 AND version=7</code>; if 0 rows change, someone else won, so reload and retry.</li><li>Best when conflicts are rare (editing a profile, a wiki page). No locks held while the user thinks.</li><li>HTTP equivalent: ETag with If-Match, returning 412 on mismatch.</li></ul>
<h4>MVCC</h4><ul><li>An update writes a new row version stamped with the transaction ID; old versions stay until no transaction can see them (then VACUUM or purge removes them).</li><li>Each transaction reads a <b>snapshot</b>: readers don’t block writers and writers don’t block readers.</li><li>Used by PostgreSQL, MySQL InnoDB, Oracle, CockroachDB.</li><li>Cost: dead versions bloat tables; long-running transactions stop cleanup.</li></ul>
<h4>Deadlocks</h4><ul><li>Transaction A locks row 1 then wants row 2; B locks row 2 then wants row 1. The database detects the cycle and aborts one.</li><li>Prevent by locking rows in a consistent order (sort by ID), keeping transactions short, and retrying aborted ones.</li></ul>
<h4>Anomalies to name</h4><p>Lost update, dirty read, non-repeatable read, phantom read, write skew (two doctors each go off call because each saw the other on call). Isolation levels decide which are possible; see Transactions.</p>
<h4>Across services</h4><p>The same ideas scale out: conditional writes in DynamoDB (optimistic), distributed locks with fencing tokens (pessimistic), and atomic Redis operations for counters.</p>`,
pit:[`Holding a lock while calling an external API or waiting for user input.`,`Read-modify-write in application code without a lock or version check (the lost update).`,`Ignoring deadlock retries.`],
say:`“Seat holds use a conditional update, so only one request can flip the seat from free to held; the loser gets a clean ‘already taken’.”`,
links:[[`PostgreSQL: concurrency control and MVCC`,`https://www.postgresql.org/docs/current/mvcc-intro.html`],[`PostgreSQL: explicit locking`,`https://www.postgresql.org/docs/current/explicit-locking.html`],[`Optimistic concurrency control (Wikipedia)`,`https://en.wikipedia.org/wiki/Optimistic_concurrency_control`]]},

{id:'db-internals',nw:1,cat:'Data',t:'Inside a database: query execution, WAL and the buffer pool',sum:'What actually happens between sending SQL and getting rows back.',
def:`A database turns SQL into an execution plan, reads fixed-size <b>pages</b> through an in-memory <b>buffer pool</b>, and makes writes durable by appending them to a <b>write-ahead log (WAL)</b> before changing data files. Understanding this explains why indexes, memory and sequential writes matter so much.`,
ex:`<code>SELECT * FROM orders WHERE user_id=42</code>: the parser checks syntax, the planner sees an index on user_id and estimates 30 rows, the executor walks the B-tree to those rows’ pages, which are already in the buffer pool, so the query takes 0.2 ms instead of 10 ms from disk.`,
body:`<h4>How a query runs</h4><ol><li><b>Parse</b>: SQL text into a syntax tree; check tables and columns exist.</li><li><b>Rewrite</b>: expand views, apply rules.</li><li><b>Plan / optimise</b>: estimate costs from table statistics and pick the cheapest plan: sequential scan or index scan, join order, join algorithm (nested loop, hash join, merge join).</li><li><b>Execute</b>: run the plan, pulling rows through operators.</li></ol><p>Stale statistics cause bad plans, which is why ANALYZE matters.</p>
<h4>Storage</h4><ul><li>Data lives in <b>pages</b> (8 KB in Postgres, 16 KB in InnoDB). Reading one row means reading its whole page.</li><li>The <b>buffer pool</b> caches hot pages in RAM. If the working set fits in memory, most reads never touch disk; that’s why “more RAM” fixes many slow databases.</li><li>Rows can be stored in a heap (Postgres) or clustered by primary key (InnoDB), which makes primary-key range scans fast.</li></ul>
<h4>Write-ahead log</h4><ul><li>Every change is first appended to the WAL and flushed (fsync) at commit. Data pages are updated in memory and written later.</li><li>After a crash, replay the WAL from the last checkpoint to recover.</li><li>Sequential appends are fast, which is why commits are cheap.</li><li>The WAL is also how replication works: followers replay the leader’s log. CDC tools read it too.</li></ul>
<h4>Data structures that power databases</h4><ul><li><b>B+ tree</b>: sorted, shallow index for reads and range queries (most SQL).</li><li><b>LSM tree</b>: memtable (often a <b>skip list</b>) → sorted SSTable files, compacted in the background; great write throughput (Cassandra, RocksDB).</li><li><b>Hash index</b>: O(1) exact lookups (Redis, Bitcask).</li><li><b>Inverted index</b>: words → documents (Elasticsearch).</li><li><b>R-tree / geohash</b>: spatial data. <b>Bloom filter</b>: skip files that can’t contain a key. <b>Bitmap</b>: low-cardinality columns in warehouses.</li></ul>
<h4>Row vs column storage</h4><p>Row stores keep a row’s fields together (fast to read or write a whole record: OLTP). Column stores keep each column together, compress it well and scan only needed columns (fast aggregates over billions of rows: OLAP; ClickHouse, BigQuery, Redshift).</p>`,
pit:[`Assuming an index is always used; the planner may choose a scan if the index isn’t selective.`,`Running OLAP aggregates on the OLTP primary.`,`Turning off fsync for speed and losing committed data on a crash.`],
say:`“The working set is ~40 GB, so a 64 GB instance keeps it in the buffer pool; heavy analytics goes to a column store fed by CDC.”`,
links:[[`PostgreSQL: write-ahead logging`,`https://www.postgresql.org/docs/current/wal-intro.html`],[`Use The Index, Luke (SQL indexing and tuning)`,`https://use-the-index-luke.com/`],[`Database internals overview: the CMU database course`,`https://15445.courses.cs.cmu.edu/`]]},

{id:'durability-storage',nw:1,cat:'Data',t:'Durable storage: RAID, erasure coding, checksums and distributed file systems',sum:'How storage systems survive failing disks without losing a byte.',
def:`Disks fail constantly at scale. Storage systems stay durable with <b>replication</b> (full copies), <b>RAID</b> (combining disks in one machine), <b>erasure coding</b> (splitting data into pieces plus parity so any k of n pieces rebuild it) and <b>checksums</b> (detecting silent corruption). Distributed file systems like GFS/HDFS apply these across thousands of machines.`,
ex:`S3-style storage with a 6+3 erasure code splits an object into 6 data and 3 parity chunks across 9 machines. Any 3 can fail and the object is still readable, using 1.5× the space instead of 3× for triple replication.`,
body:`<h4>RAID levels</h4><ul><li><b>RAID 0</b>: striping. Fast, no redundancy; one disk failure loses everything.</li><li><b>RAID 1</b>: mirroring. Survives a disk failure, 2× space.</li><li><b>RAID 5</b>: striping with one parity block. Survives one failure; slow rebuilds on large disks.</li><li><b>RAID 6</b>: two parity blocks. Survives two failures.</li><li><b>RAID 10</b>: mirrored stripes. Fast and redundant, 2× space; common for databases.</li></ul><p>RAID protects against a disk failure, not a machine, rack or data-centre failure. It is not a backup.</p>
<h4>Replication vs erasure coding</h4><ul><li><b>3× replication</b>: simple, fast reads and repairs, 200% overhead. Good for hot data.</li><li><b>Erasure coding</b> (Reed–Solomon k+m): 30–50% overhead with similar or better durability, but reads and repairs need several machines and more CPU. Good for warm and cold data.</li><li>Spread pieces across racks and zones so one failure domain can’t take out too many.</li></ul>
<h4>Checksums</h4><ul><li>Disks and networks occasionally flip bits silently. Store a checksum (CRC32C, SHA-256) with every block; verify on read; re-fetch from another copy on mismatch.</li><li>Background <b>scrubbing</b> re-reads data to find rot before you need it.</li><li>TCP has a weak checksum; serious systems add their own end to end.</li></ul>
<h4>GFS / HDFS design</h4><ul><li>Files split into large chunks (64–128 MB), each replicated 3× across racks.</li><li>A <b>master / NameNode</b> keeps metadata (file → chunks → locations) in memory; <b>chunk servers / DataNodes</b> store data.</li><li>Clients ask the master where chunks are, then stream data directly from chunk servers, so the master is never in the data path.</li><li>Optimised for huge sequential reads and appends (MapReduce, logs), not small random writes.</li><li>Weak spot: the single master; solved later with standby masters and federation.</li></ul>
<h4>Storage tiers</h4><p>Memory → local NVMe → network block storage (EBS) → network file storage (NFS/EFS) → object storage (S3) → archive (Glacier). Each step is cheaper and slower.</p>`,
pit:[`Treating RAID or replication as a backup; deletes and corruption replicate too.`,`Putting all replicas in one rack or zone.`,`Erasure coding hot, small, frequently updated data.`],
say:`“Hot objects are triple-replicated across zones; after 30 days they move to 6+3 erasure coding, which halves the storage bill with the same durability.”`,
links:[[`The Google File System paper (2003)`,`https://static.googleusercontent.com/media/research.google.com/en//archive/gfs-sosp2003.pdf`],[`Erasure code (Wikipedia)`,`https://en.wikipedia.org/wiki/Erasure_code`],[`RAID levels (Wikipedia)`,`https://en.wikipedia.org/wiki/Standard_RAID_levels`]]},

{id:'migrations',nw:1,cat:'Data',t:'Zero-downtime migrations and schema evolution',sum:'Changing schemas, data formats and whole databases while traffic keeps flowing.',
def:`Real systems can’t stop for upgrades. <b>Expand–contract</b> (parallel change) evolves a schema in backward-compatible steps. <b>Dual writes, backfills and shadow reads</b> move data between databases safely. <b>Schema evolution rules</b> (Avro, Protobuf) let old and new code read each other’s messages.`,
ex:`Renaming <code>users.name</code> to <code>full_name</code> without downtime: add <code>full_name</code>; write both columns; backfill old rows; switch reads to <code>full_name</code>; stop writing <code>name</code>; drop it weeks later. Each deploy is safe to roll back.`,
body:`<h4>Expand–contract for schemas</h4><ol><li><b>Expand</b>: add new columns or tables as nullable or with defaults. Old code ignores them.</li><li><b>Dual write</b>: new code writes old and new.</li><li><b>Backfill</b>: copy historical data in small batches, throttled to protect the database.</li><li><b>Switch reads</b> to the new shape, behind a feature flag.</li><li><b>Contract</b>: stop writing the old shape, then drop it.</li></ol><p>Rules: never rename or drop in the same deploy as the code change; add indexes concurrently (<code>CREATE INDEX CONCURRENTLY</code>); avoid long table locks; large-table changes use tools like gh-ost or pt-online-schema-change.</p>
<h4>Moving to a new database</h4><ol><li>Snapshot and bulk-copy existing data.</li><li>Stream ongoing changes with CDC (or dual writes from the app).</li><li><b>Shadow reads</b>: read from both, compare, log mismatches, serve the old one.</li><li>Gradually shift read traffic (1% → 100%), then writes.</li><li>Keep the old system in sync for a while so you can roll back.</li></ol>
<h4>Message and API compatibility</h4><ul><li><b>Backward compatible</b>: new code reads old data. <b>Forward compatible</b>: old code reads new data (ignores unknown fields).</li><li>Avro and Protobuf enforce this: add optional fields with defaults, never reuse field numbers, never change types.</li><li>A <b>schema registry</b> rejects incompatible changes to Kafka topics before they break consumers.</li></ul>
<h4>Deploy order</h4><p>Database changes ship before the code that needs them; code that stops using something ships before the database removes it. With mixed versions running during a rolling deploy, every step must work with both.</p>`,
pit:[`Renaming a column in one deploy and breaking every running old instance.`,`Backfilling millions of rows in one transaction and locking the table.`,`Cutting over with no way back.`],
say:`“I’ll migrate with CDC plus shadow reads, compare results for a week, shift traffic gradually, and keep the old store in sync for rollback.”`,
links:[[`Martin Fowler: Parallel change (expand–contract)`,`https://martinfowler.com/bliki/ParallelChange.html`],[`Stripe: online migrations at scale`,`https://stripe.com/blog/online-migrations`],[`Confluent: schema evolution and compatibility`,`https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html`]]},

{id:'eviction',nw:1,cat:'Caching',t:'Cache eviction, distributed caches and Memcached vs Redis',sum:'What to throw out when the cache is full, and how caches span many machines.',
def:`A cache has limited memory, so an <b>eviction policy</b> decides what to remove: least recently used (LRU), least frequently used (LFU), first in first out (FIFO), or by time to live (TTL). A <b>distributed cache</b> spreads keys across many nodes, usually with consistent hashing.`,
ex:`A product cache holds 1 million items in 8 GB. During a sale, a scan of the whole catalogue by a crawler would flush the hot items under plain LRU. A frequency-aware policy (LFU or W-TinyLFU) keeps the genuinely popular products.`,
body:`<h4>Eviction policies</h4><ul><li><b>LRU</b>: evict what was used longest ago. Simple (hash map + doubly linked list, O(1)). Weak against one-off scans.</li><li><b>LFU</b>: evict the least-used. Keeps long-term favourites; needs decay so old popularity fades.</li><li><b>FIFO</b>: evict the oldest inserted. Cheap, ignores popularity.</li><li><b>Random</b>: surprisingly decent and cheap.</li><li><b>TTL</b>: every entry expires after a fixed time; mainly for freshness, not space.</li><li><b>ARC, 2Q, W-TinyLFU</b> (Caffeine): mix recency and frequency, resist scans; best hit rates in practice.</li><li><b>Redis</b> policies: noeviction, allkeys-lru, allkeys-lfu, volatile-ttl and others; it approximates LRU/LFU by sampling.</li></ul>
<h4>Where caches live</h4><ul><li><b>Local (in-process)</b>: fastest (nanoseconds), but each server has its own copy, so invalidation is hard and memory is duplicated.</li><li><b>Distributed / global</b>: a shared Redis or Memcached cluster; one copy, ~0.5 ms over the network.</li><li><b>Two-level (near cache)</b>: small local cache with short TTL in front of the shared one, for very hot keys.</li></ul>
<h4>Distributed cache mechanics</h4><ul><li>Keys spread across nodes by consistent hashing, so adding a node remaps only ~1/N of keys.</li><li>Replicas for availability (Redis Cluster), or none (Memcached: a lost node is just misses).</li><li>Hot keys overload one node: replicate them, add local caching, or split the key.</li></ul>
<h4>Memcached vs Redis</h4><ul><li><b>Memcached</b>: simple string key-value, multi-threaded, no persistence or replication. Great as a pure, huge, simple cache.</li><li><b>Redis</b>: rich data structures, persistence, replication, clustering, Lua scripts, pub/sub, streams. Single-threaded command execution (I/O threads help). The default choice today.</li></ul>
<h4>Sizing</h4><p>Size the cache for the working set (often ~20% of daily read data). Measure hit ratio: below ~80% usually means too small, wrong keys or TTLs too short.</p>`,
pit:[`No maxmemory policy, so Redis rejects writes when full.`,`Caching everything with the same TTL, causing synchronized expiry (an avalanche).`,`Local caches on 100 servers with no invalidation, serving stale data for minutes.`],
say:`“The working set is ~20 GB, so a 3-shard Redis cluster with allkeys-lfu; the top 1,000 products also sit in a 10-second local cache to absorb hot-key traffic.”`,
links:[[`Cache replacement policies (Wikipedia)`,`https://en.wikipedia.org/wiki/Cache_replacement_policies`],[`Redis: key eviction`,`https://redis.io/docs/latest/develop/reference/eviction/`],[`Caffeine: W-TinyLFU design`,`https://github.com/ben-manes/caffeine/wiki/Efficiency`]]},

{id:'brokers',nw:1,cat:'Messaging',t:'Message brokers compared: RabbitMQ, Kafka, SQS and Pulsar',sum:'Queue features in depth, and which broker fits which job.',
def:`A <b>message broker</b> stores messages between producers and consumers. Classic brokers (RabbitMQ, SQS) are <b>queues</b>: a message is delivered, acknowledged and deleted. Log-based brokers (Kafka, Pulsar, Kinesis) are <b>event streams</b>: messages are appended to a durable log, kept for days, and each consumer tracks its own position.`,
ex:`An order service publishes OrderPlaced to Kafka. Billing, inventory, email and analytics each read it at their own pace; analytics can replay last week’s orders. Separately, a thumbnail job queue in SQS spreads resize tasks across 50 workers and deletes each task when done.`,
body:`<h4>Queue features to know</h4><ul><li><b>Push vs pull</b>: RabbitMQ pushes to consumers (with a prefetch limit); Kafka and SQS consumers pull.</li><li><b>Acknowledgement and visibility timeout</b>: an unacked message reappears for another consumer.</li><li><b>FIFO vs best-effort order</b>: strict order costs throughput; usually ordered per key (message group, partition).</li><li><b>Delay / scheduled delivery</b>: deliver after N seconds (reminders, retries).</li><li><b>Dead-letter queue</b>: messages that fail N times go aside for inspection instead of blocking the queue.</li><li><b>Poison pill</b>: a message that always crashes the consumer; the DLQ isolates it.</li><li><b>Delivery semantics</b>: at-most-once, at-least-once (the norm), effectively-once with idempotent consumers or transactions.</li><li><b>Backpressure</b>: queue depth grows when consumers are slow; autoscale consumers on it, cap it, or shed load.</li></ul>
<h4>The brokers</h4><ul><li><b>RabbitMQ</b>: smart broker with exchanges (direct, topic, fanout, headers) and routing keys; per-message acks, priorities, TTLs. Great for task queues and complex routing; tens of thousands of messages per second per node; messages gone once consumed.</li><li><b>Kafka</b>: partitioned, replicated log; consumer groups; retention by time or size; replay; very high throughput (sequential disk, batching, zero-copy). Ordering per partition. Best for event streaming, CDC, logs, analytics.</li><li><b>SQS / SNS</b>: fully managed queue and fan-out; nothing to run; standard (at-least-once, best-effort order) or FIFO queues. Great default on AWS.</li><li><b>Pulsar</b>: streaming plus queuing, storage separated from brokers (BookKeeper), multi-tenant, geo-replication built in.</li><li><b>Redis Streams / lists</b>: lightweight queues when you already run Redis.</li><li><b>NATS</b>: very fast, simple pub/sub; JetStream adds persistence.</li></ul>
<h4>Broker vs event stream vs ESB</h4><ul><li>A <b>broker</b> moves commands to whoever does the work and forgets them.</li><li>An <b>event stream</b> is a durable record of facts that many systems read and replay.</li><li>An <b>enterprise service bus</b> (older SOA) puts routing, transformation and orchestration in a central bus; powerful but becomes a bottleneck and a single team’s chokepoint. Modern style: “smart endpoints, dumb pipes”.</li></ul>
<h4>How to choose</h4><p>Background jobs and per-task retries → SQS or RabbitMQ. Many consumers of the same events, replay, high volume, ordering per key → Kafka. Managed and simple on one cloud → that cloud’s queue and stream services.</p>`,
pit:[`Using Kafka as a job queue that needs per-message retries and delays without building them.`,`One Kafka partition for a topic that needs throughput.`,`No DLQ, so one bad message blocks a FIFO queue forever.`],
say:`“Domain events go to Kafka, keyed by order ID for per-order ordering, kept 7 days for replay. Thumbnail jobs go on SQS with a DLQ after 5 attempts.”`,
links:[[`RabbitMQ tutorials`,`https://www.rabbitmq.com/tutorials`],[`Apache Kafka documentation`,`https://kafka.apache.org/documentation/`],[`Amazon SQS dead-letter queues`,`https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html`]]},

{id:'eda',nw:1,cat:'Messaging',t:'Event-driven architecture, orchestration and choreography',sum:'Building systems that react to events instead of calling each other.',
def:`In <b>event-driven architecture</b> (EDA), services announce facts (“OrderPlaced”) and others react, instead of calling each other directly. Multi-step workflows are coordinated either by <b>choreography</b> (each service reacts to events, no central brain) or <b>orchestration</b> (a coordinator tells each service what to do next).`,
ex:`Food delivery: OrderPlaced → the restaurant service accepts → PaymentCaptured → the dispatch service assigns a rider → RiderAssigned → the notification service texts the customer. Adding a loyalty-points service means subscribing to OrderDelivered, with no change to anyone else.`,
body:`<h4>Kinds of events</h4><ul><li><b>Event notification</b>: “order 42 changed”; consumers call back for details. Small, but adds calls.</li><li><b>Event-carried state transfer</b>: the event carries the data consumers need, so they keep their own copy and don’t call back.</li><li><b>Domain event</b> vs <b>command</b>: an event is a past fact anyone may react to; a command (“ChargeCard”) is a request to one specific service.</li></ul>
<h4>Components</h4><p>Producers, an event broker (Kafka, SNS, EventBridge, Pulsar), consumers, and often a schema registry and an event catalogue so teams know what exists.</p>
<h4>Choreography</h4><ul><li>No central coordinator; services subscribe and react.</li><li>Loose coupling and easy to add consumers.</li><li>Hard to see the whole flow, debug or change step order; risk of cyclic event chains.</li></ul>
<h4>Orchestration</h4><ul><li>A workflow engine or saga orchestrator (Temporal, AWS Step Functions, Camunda, Netflix Conductor) holds the state of each workflow and calls each step, with retries, timeouts and compensations.</li><li>Clear, visible, testable flows; the orchestrator becomes a central dependency.</li><li>A common split: choreography between domains, orchestration inside a complex workflow (order fulfilment, onboarding).</li></ul>
<h4>Hard parts</h4><ul><li><b>Reliable publishing</b>: write to the database and publish the event atomically with the transactional outbox or CDC, or you’ll lose or invent events.</li><li><b>Duplicates and order</b>: consumers must be idempotent; order holds only per partition key.</li><li><b>Eventual consistency</b>: the UI must cope with “processing” states.</li><li><b>Observability</b>: correlation IDs carried in every event, plus distributed tracing.</li><li><b>Versioning</b>: events are a public contract; evolve them compatibly.</li></ul>
<h4>Real examples</h4><p>McDonald’s, Uber, Netflix and most fintechs run event-driven backbones on Kafka or cloud event buses; payments and order pipelines use orchestration for the money-moving steps.</p>`,
pit:[`Publishing events after the DB commit without an outbox, so a crash loses them.`,`Choreographing a 10-step money flow that nobody can trace.`,`Events with no schema or versioning.`],
say:`“Services publish domain events through an outbox. The checkout saga is orchestrated by Temporal because it moves money and needs compensations; everything downstream just subscribes.”`,
links:[[`Martin Fowler: What do you mean by “event-driven”?`,`https://martinfowler.com/articles/201701-event-driven.html`],[`Microservices.io: Saga pattern`,`https://microservices.io/patterns/data/saga.html`],[`Temporal documentation`,`https://docs.temporal.io/`]]}
]);
window.HLD_TOPICS=(window.HLD_TOPICS||[]).concat([
{id:'fault-tolerance',nw:1,cat:'Reliability',t:'Fault tolerance, heartbeats and failure detection',sum:'Finding single points of failure, noticing dead nodes, and surviving them.',
def:`<b>Reliability</b> is doing the right thing over time; <b>availability</b> is being reachable; <b>fault tolerance</b> is continuing to work, with no visible interruption, while parts fail. Systems notice failures with <b>heartbeats</b> and health checks, and survive them with redundancy, failover and clustering.`,
ex:`A Kafka broker stops sending heartbeats to the controller. After 10 seconds it’s declared dead, a follower replica becomes leader for its partitions, producers and consumers reconnect, and no acknowledged message is lost.`,
body:`<h4>Find single points of failure (SPOF)</h4><p>Walk the diagram and ask of every box: “if this dies, what stops?” Usual suspects: one load balancer, one database primary, one Redis, one NAT gateway, one region, a config server, DNS, a certificate about to expire, one person who knows how to deploy. Fix each with redundancy or make its failure harmless.</p>
<h4>High availability vs fault tolerance</h4><ul><li><b>High availability</b>: a failure causes a short blip (seconds of failover) — standby databases, multiple instances.</li><li><b>Fault tolerance</b>: no interruption at all — active-active replicas, quorum writes, RAID. Costs more.</li></ul>
<h4>Heartbeats and health checks</h4><ul><li><b>Heartbeat</b>: each node periodically says “I’m alive” to a monitor or its peers. Missing N heartbeats → suspected dead.</li><li><b>Liveness vs readiness</b>: liveness means “restart me if this fails”; readiness means “don’t send me traffic yet” (warming caches, overloaded).</li><li><b>Shallow vs deep checks</b>: a deep check that pings the database can make every server look dead when the database blips, causing a cascade. Keep load-balancer checks shallow.</li></ul>
<h4>Failure detectors</h4><ul><li><b>Timeout-based</b>: simple, but one number can’t fit both a quiet network and a congested one.</li><li><b>Phi accrual</b> (Cassandra, Akka): outputs a suspicion level from the history of heartbeat gaps, adapting to network conditions.</li><li><b>SWIM / gossip</b>: nodes probe random peers and ask others to probe indirectly before declaring a death, which avoids false alarms from one bad link.</li><li>There’s no perfect detector: a slow node and a dead node look the same. That’s why leader election needs <b>leases and fencing tokens</b>.</li></ul>
<h4>Clustering</h4><ul><li>A group of nodes acting as one service, with shared membership and failover.</li><li><b>Active-active</b>: all nodes serve; capacity must survive losing one (N+1).</li><li><b>Active-passive</b>: a standby takes over (via a virtual IP, DNS change or leader election).</li><li>Clustering vs load balancing: a load balancer spreads requests; a cluster also coordinates state and membership.</li></ul>
<h4>Disaster recovery strategies (cheapest to fastest)</h4><ol><li><b>Backup and restore</b> (RTO hours).</li><li><b>Pilot light</b>: data replicated, minimal infrastructure ready.</li><li><b>Warm standby</b>: a scaled-down copy running.</li><li><b>Hot site / multi-site active-active</b> (RTO near zero).</li></ol><p>Test it: game days and chaos engineering (Netflix Chaos Monkey) prove failover works before a real outage.</p>`,
pit:[`Deep health checks that take the whole fleet out when a dependency hiccups.`,`Two of everything in one availability zone.`,`Never testing failover or restores.`],
say:`“Every tier has N+1 instances across three zones. Load-balancer checks are shallow; the database fails over automatically with fencing so the old primary can’t write.”`,
links:[[`Akka: phi accrual failure detector`,`https://doc.akka.io/docs/akka/current/typed/failure-detector.html`],[`AWS: disaster recovery options in the cloud`,`https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html`],[`Netflix: Chaos Monkey`,`https://netflix.github.io/chaosmonkey/`]]},

{id:'arch-styles',nw:1,cat:'Architecture',t:'Architecture styles: monolith to microservices, serverless and P2P',sum:'The big shapes a system can take, and when each one fits.',
def:`An <b>architecture style</b> is the overall shape of a system: how it’s split into deployable parts and how they talk. The main styles are client–server, N-tier, monolith, modular monolith, service-oriented (SOA), microservices, event-driven, serverless and peer-to-peer.`,
ex:`Shopify runs a very large modular monolith in Ruby on Rails, split into well-bounded components inside one codebase. Netflix runs over a thousand microservices. Both serve huge scale; each fits its organisation.`,
body:`<h4>The styles</h4><ul>
<li><b>Client–server</b>: clients request, servers respond. The base of the web.</li>
<li><b>N-tier</b>: presentation, application (business logic) and data tiers, each scaled separately. 3-tier is the classic web app; 2-tier puts logic in the client or database; 1-tier is everything on one machine.</li>
<li><b>Monolith</b>: one codebase, one deployable, one database. Fast to build, simple to test and deploy, easy transactions. Pain arrives with large teams (merge conflicts, slow builds, risky deploys) and uneven scaling needs.</li>
<li><b>Modular monolith</b>: one deployable, but strict internal modules with their own data and interfaces. Most of microservices’ team benefits without the network. The recommended starting point.</li>
<li><b>SOA</b>: coarse-grained services, often sharing an enterprise service bus and databases. The predecessor of microservices.</li>
<li><b>Microservices</b>: small services, each owning its data, deployed independently by one team. Independent scaling and releases; costs are network failures, distributed data, eventual consistency and heavy platform needs (CI/CD, observability, service discovery).</li>
<li><b>Event-driven</b>: services communicate by publishing and consuming events (see EDA).</li>
<li><b>Serverless</b>: functions (Lambda, Cloud Functions) run on demand; you pay per invocation and never manage servers. Great for spiky or glue workloads; watch cold starts, time limits, vendor lock-in and cost at steady high volume.</li>
<li><b>Peer-to-peer</b>: every node is both client and server (BitTorrent, blockchains, WebRTC calls). No central bottleneck; hard to secure, discover and keep consistent.</li></ul>
<h4>Patterns around services</h4><ul><li><b>API gateway</b>: one entry point for routing, auth and rate limits.</li><li><b>Backend for frontend (BFF)</b>: a separate API layer per client type (web, iOS, TV) shaped for that client’s screens, owned by that client’s team.</li><li><b>Strangler fig</b>: replace a legacy system piece by piece behind a routing layer.</li><li><b>Sidecar</b>: a helper process next to each service (proxy, log shipper).</li><li><b>Database per service</b> and <b>API composition</b> / CQRS for queries across services.</li></ul>
<h4>The distributed monolith trap</h4><p>Services that must deploy together, share a database or call each other synchronously in long chains have the costs of both styles and the benefits of neither. Signs: one change touches five services; one slow service takes down the rest.</p>
<h4>How to choose</h4><p>Small team or new product → monolith or modular monolith. Many teams, clear domain boundaries, parts with very different scaling or release needs → microservices, split along business capabilities (domain-driven design’s bounded contexts). Spiky event handlers → serverless.</p>`,
pit:[`Starting a 3-person startup with 20 microservices.`,`Splitting services by technical layer (a “database service”) instead of business capability.`,`Sharing one database across “microservices”.`],
say:`“At this team size I’d start with a modular monolith with clean module boundaries, and extract the media pipeline first because it scales differently.”`,
links:[[`Martin Fowler: Microservices`,`https://martinfowler.com/articles/microservices.html`],[`Martin Fowler: MonolithFirst`,`https://martinfowler.com/bliki/MonolithFirst.html`],[`Sam Newman: Backends for frontends`,`https://samnewman.io/patterns/architectural/bff/`]]},

{id:'containers',nw:1,cat:'Architecture',t:'VMs, containers, Kubernetes and serverless',sum:'How code actually gets packaged, scheduled and run in production.',
def:`A <b>virtual machine</b> runs a full guest OS on a hypervisor. A <b>container</b> packages an app with its dependencies and shares the host kernel, so it starts in seconds and uses little overhead. <b>Kubernetes</b> schedules containers across a cluster and keeps the desired number running. <b>Serverless</b> platforms run your function only when triggered.`,
ex:`A team declares “run 6 replicas of the orders API, 500m CPU and 512 MB each, scale to 30 when CPU > 70%”. Kubernetes places them on nodes, restarts crashed ones, rolls out new versions gradually and routes traffic through a Service.`,
body:`<h4>VMs vs containers</h4><ul><li><b>VMs</b>: strong isolation (separate kernels), minutes to boot, GBs of overhead. Hypervisors: type 1 on bare metal (KVM, Xen, ESXi), type 2 on a host OS.</li><li><b>Containers</b>: process isolation via Linux namespaces and cgroups; seconds to start, MBs of overhead; weaker isolation (shared kernel). Images are layered and immutable.</li><li>Clouds run containers inside VMs; micro-VMs (Firecracker) give VM isolation with container speed — that’s what AWS Lambda uses.</li></ul>
<h4>Kubernetes concepts</h4><ul><li><b>Pod</b>: one or more containers scheduled together. <b>Deployment</b>: desired replicas and rolling updates. <b>Service</b>: stable name and load balancing to pods (ClusterIP, NodePort, LoadBalancer). <b>Ingress / Gateway</b>: HTTP routing from outside.</li><li><b>ConfigMap / Secret</b>: configuration and credentials. <b>HPA</b>: autoscale pods on CPU or custom metrics; the cluster autoscaler adds nodes.</li><li><b>StatefulSet</b>: stable identities and volumes for databases and Kafka. <b>DaemonSet</b>: one pod per node (log agents). <b>Job / CronJob</b>: batch work.</li><li>Control plane (API server, etcd, scheduler, controllers) continually reconciles actual state toward desired state.</li><li>Patterns: sidecar, ambassador, adapter, init containers.</li></ul>
<h4>Serverless</h4><ul><li>Functions triggered by HTTP, queues, file uploads or schedules; scale to zero and up to thousands of instances automatically.</li><li><b>Cold start</b>: the first request to a new instance waits for it to boot (tens of ms to seconds). Mitigate with provisioned concurrency, small packages, fast runtimes.</li><li>Limits: max duration, memory, concurrency; connections to SQL databases need a proxy.</li><li>Cheap for spiky or low traffic; often more expensive than containers at steady high load.</li></ul>
<h4>The twelve-factor app (cloud-native basics)</h4><p>One codebase per app; explicit dependencies; config in the environment; backing services as attached resources; separate build, release and run; stateless processes; port binding; scale by adding processes; fast startup and graceful shutdown; dev/prod parity; logs as event streams; admin tasks as one-off processes.</p>
<h4>Infrastructure as code and config</h4><p>Terraform, Pulumi or CloudFormation describe infrastructure in version-controlled files. Runtime configuration lives in a config service or feature-flag system so it can change without a deploy.</p>`,
pit:[`Storing state on a container’s local disk.`,`No resource limits, so one noisy pod starves its neighbours.`,`Choosing Kubernetes for a tiny app a managed platform could run.`],
say:`“Stateless services run as Kubernetes Deployments with HPA on CPU; Kafka and the databases are managed services, so we don’t run stateful workloads ourselves.”`,
links:[[`Kubernetes: concepts overview`,`https://kubernetes.io/docs/concepts/overview/`],[`The Twelve-Factor App`,`https://12factor.net/`],[`AWS Lambda: how it works`,`https://docs.aws.amazon.com/lambda/latest/dg/concepts-basics.html`]]},

{id:'passwords',nw:1,cat:'Security',t:'Storing passwords, MFA, and encoding vs encryption vs hashing',sum:'Getting credentials right, and the four words people mix up.',
def:`Passwords must never be stored readable. Store a <b>slow, salted hash</b> (Argon2id, bcrypt or scrypt). <b>Encoding</b> changes format (anyone can reverse it), <b>encryption</b> hides data (reversible with a key), <b>hashing</b> is one-way, and <b>tokenisation</b> swaps sensitive data for a meaningless token stored in a vault.`,
ex:`When a site’s user table leaks, bcrypt hashes with a cost factor of 12 take attackers years to crack for strong passwords. Plain SHA-256 hashes would fall in hours on GPUs, and unsalted ones fall instantly to precomputed tables.`,
body:`<h4>The four words</h4><ul><li><b>Encoding</b> (Base64, URL encoding): for transport, not secrecy.</li><li><b>Encryption</b> (AES-GCM symmetric; RSA/ECC asymmetric): confidentiality, reversible with the key.</li><li><b>Hashing</b> (SHA-256 for integrity; Argon2/bcrypt for passwords): one-way fingerprints.</li><li><b>Tokenisation</b>: replace a card number with a token like tok_93f…; the real value lives only in a locked-down vault. Shrinks compliance scope (PCI DSS).</li></ul>
<h4>Password storage</h4><ol><li>Generate a unique random <b>salt</b> per user, so identical passwords produce different hashes and rainbow tables are useless.</li><li>Hash with a deliberately slow, memory-hard function: <b>Argon2id</b> (preferred), scrypt, or bcrypt. Tune the cost so one hash takes ~100–500 ms.</li><li>Optionally add a <b>pepper</b>: a secret kept outside the database (in a KMS or HSM).</li><li>Compare in constant time. Re-hash with stronger settings when users log in.</li></ol><p>Never: plain text, reversible encryption, fast hashes (MD5, SHA-1, plain SHA-256).</p>
<h4>Symmetric vs asymmetric</h4><ul><li><b>Symmetric</b>: one shared key; fast; used for bulk data.</li><li><b>Asymmetric</b>: public/private key pair; slow; used for key exchange and <b>digital signatures</b> (sign with the private key, anyone verifies with the public key).</li><li>TLS uses asymmetric crypto to agree on a symmetric session key.</li></ul>
<h4>Beyond passwords</h4><ul><li><b>MFA</b>: something you know + have + are. <b>TOTP</b> (Google Authenticator): server and app share a secret; both compute HMAC(secret, current 30-second window) → 6 digits.</li><li><b>Passkeys / WebAuthn</b>: a private key on the device signs a challenge; nothing reusable is sent or stored on the server, so phishing and leaks don’t work.</li><li><b>Password managers</b>: encrypt the vault locally with a key derived from the master password; the server only stores ciphertext.</li><li>Rate-limit logins, detect credential stuffing, check passwords against known breached lists.</li></ul>`,
pit:[`Using SHA-256 or MD5 for passwords.`,`Base64 “encrypting” secrets.`,`One global salt for all users.`],
say:`“Passwords are stored as Argon2id hashes with per-user salts; card numbers never touch our database — the payment provider tokenises them.”`,
links:[[`OWASP: password storage cheat sheet`,`https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html`],[`WebAuthn guide`,`https://webauthn.guide/`],[`Time-based one-time password (Wikipedia)`,`https://en.wikipedia.org/wiki/Time-based_one-time_password`]]},

{id:'sso',nw:1,cat:'Security',t:'SSO, SAML, OIDC, mTLS and permission systems',sum:'Logging in once everywhere, machines proving identity, and deciding who may do what.',
def:`<b>Single sign-on</b> lets users log in once with an <b>identity provider</b> (IdP) and access many apps. It runs on <b>SAML</b> (XML, enterprise) or <b>OpenID Connect</b> (JSON/JWT on top of OAuth 2.0). <b>mTLS</b> makes both client and server present certificates, so services prove identity to each other. <b>Permission systems</b> (RBAC, ABAC, ReBAC) decide what an authenticated identity may do.`,
ex:`An employee logs into Okta once in the morning; opening Slack, Jira and AWS redirects briefly to Okta, which already has a session and sends back a signed assertion. No new passwords. Inside the cluster, the orders service calls payments over mTLS, and payments checks the caller’s certificate identity.`,
body:`<h4>How SSO works</h4><ol><li>The user opens an app (the <b>service provider</b>). It has no session, so it redirects to the IdP.</li><li>The IdP authenticates the user (or reuses its own session) and redirects back with a signed <b>SAML assertion</b> or an <b>OIDC ID token</b>.</li><li>The app verifies the signature, creates its own session.</li></ol><p>An <b>identity broker</b> sits between apps and several IdPs (social logins plus enterprise SAML), as Auth0 or Keycloak do.</p>
<h4>SAML vs OAuth 2.0 vs OIDC</h4><ul><li><b>SAML 2.0</b>: XML assertions via browser redirects; enterprise SSO; authentication.</li><li><b>OAuth 2.0</b>: delegated <b>authorisation</b> — an app gets a scoped access token to call an API on your behalf. Flows: authorisation code + PKCE (web/mobile), client credentials (service to service), device code (TVs). Avoid implicit and password flows.</li><li><b>OIDC</b>: adds authentication to OAuth: an ID token (JWT) saying who logged in, plus a userinfo endpoint and discovery. “Sign in with Google”.</li></ul>
<h4>Sessions, cookies, tokens</h4><ul><li>Cookie flags: HttpOnly (no JS access), Secure (HTTPS only), SameSite (CSRF protection).</li><li>Sessions are easy to revoke; JWTs are stateless but need short lifetimes, refresh tokens and a revocation list for emergencies.</li></ul>
<h4>TLS and mTLS</h4><ul><li><b>TLS</b>: the server proves identity with a certificate signed by a trusted CA; keys are agreed for encryption. SSL is its deprecated predecessor.</li><li><b>mTLS</b>: the client presents a certificate too. Standard for zero-trust service-to-service traffic, usually automated by a service mesh (SPIFFE identities, auto-rotated certs).</li></ul>
<h4>Permission systems</h4><ul><li><b>ACL</b>: a list of who can access each object.</li><li><b>RBAC</b>: users get roles, roles get permissions (admin, editor, viewer). Simple; explodes with many special cases.</li><li><b>ABAC</b>: rules over attributes (“managers can approve expenses under ₹50,000 in their own department”). Policy engines: OPA, Cedar.</li><li><b>ReBAC</b>: permissions from relationships (“editors of a folder can edit its documents”). Google <b>Zanzibar</b> stores relation tuples (doc:42#editor@user:7) and answers checks in milliseconds for Drive, YouTube and more; open-source versions: SpiceDB, OpenFGA.</li><li>Always enforce on the server, per resource; check ownership, not just login (prevents IDOR bugs).</li></ul>`,
pit:[`Using OAuth access tokens as proof of identity (that’s what OIDC ID tokens are for).`,`Checking only that the user is logged in, not that they own order 42.`,`Long-lived JWTs with no way to revoke.`],
say:`“Employees use SSO via OIDC; services authenticate with mTLS from the mesh; document sharing uses a Zanzibar-style ReBAC service so ‘folder editors can edit its files’ is one rule.”`,
links:[[`OpenID Connect: how it works`,`https://openid.net/developers/how-connect-works/`],[`Zanzibar: Google’s consistent, global authorization system (USENIX ATC ’19)`,`https://www.usenix.org/conference/atc19/presentation/pang`],[`OAuth 2.0 simplified`,`https://www.oauth.com/`]]},

{id:'web-security',nw:1,cat:'Security',t:'Web application security: OWASP, XSS, CSRF, SQL injection, CORS and SSRF',sum:'The attacks every full-stack engineer must design against.',
def:`Most breaches exploit a few well-known flaws. The <b>OWASP Top 10</b> lists them: broken access control, cryptographic failures, injection, insecure design, misconfiguration, vulnerable components, authentication failures, integrity failures, logging gaps and server-side request forgery.`,
ex:`A comment box renders user input as raw HTML. An attacker posts <code>&lt;script&gt;</code> that sends visitors’ session cookies to their server: stored XSS. Escaping output, a Content Security Policy and HttpOnly cookies each block it.`,
body:`<h4>The big attacks and their fixes</h4><ul>
<li><b>SQL / NoSQL injection</b>: input becomes part of a query. Fix: parameterised queries or an ORM, never string concatenation; least-privilege DB users.</li>
<li><b>Cross-site scripting (XSS)</b>: attacker script runs in victims’ browsers (stored, reflected, DOM-based). Fix: escape output by context (React does by default; beware <code>dangerouslySetInnerHTML</code>), sanitise rich HTML, Content-Security-Policy, HttpOnly cookies.</li>
<li><b>Cross-site request forgery (CSRF)</b>: another site makes the victim’s browser send an authenticated request. Fix: SameSite cookies, CSRF tokens, checking Origin headers; tokens in Authorization headers aren’t sent automatically.</li>
<li><b>Broken access control / IDOR</b>: changing <code>/orders/42</code> to <code>/orders/43</code> shows someone else’s order. Fix: check ownership on every request; deny by default.</li>
<li><b>SSRF</b>: the server fetches a URL the attacker supplies, reaching internal services or cloud metadata (169.254.169.254). Fix: allow-lists, block private ranges, separate egress proxies.</li>
<li><b>Authentication weaknesses</b>: credential stuffing, brute force, weak resets. Fix: rate limits, MFA, breached-password checks, secure reset tokens.</li>
<li><b>Insecure deserialisation and file uploads</b>: validate types, scan files, store uploads in object storage, never execute them.</li>
<li><b>Vulnerable dependencies</b>: scan with Dependabot or Snyk; supply-chain controls (lock files, signed artifacts).</li></ul>
<h4>CORS</h4><p>Browsers block a page from reading responses from another origin unless that server allows it with <code>Access-Control-Allow-Origin</code>. Requests with custom headers or methods send a <b>preflight</b> OPTIONS first. CORS protects users’ browsers; it isn’t server-side access control, and <code>*</code> with credentials is never allowed.</p>
<h4>Defence in depth for a system design</h4><ul><li>Edge: WAF, DDoS protection, bot management, rate limits.</li><li>Transport: HTTPS everywhere, HSTS, mTLS inside.</li><li>App: input validation, output encoding, authorisation per resource, security headers.</li><li>Data: encryption at rest, field-level encryption, tokenisation, least privilege.</li><li>Ops: secrets manager, audit logs, alerting on anomalies, patching, DevSecOps scans in CI.</li></ul>`,
pit:[`Trusting client-side validation.`,`Thinking CORS protects your API from attackers (curl ignores it).`,`Building SQL with string concatenation “just for this admin query”.`],
say:`“Every request is authorised per resource, queries are parameterised, React escapes output and we send a strict CSP; the image-import feature fetches through an egress proxy that blocks internal IPs.”`,
links:[[`OWASP Top 10`,`https://owasp.org/www-project-top-ten/`],[`OWASP Cheat Sheet Series`,`https://cheatsheetseries.owasp.org/`],[`MDN: Cross-origin resource sharing (CORS)`,`https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS`]]},

{id:'payments',nw:1,cat:'Patterns',t:'Payment systems in depth',sum:'Moving money exactly once: PSPs, idempotency, ledgers and reconciliation.',
def:`A payment system takes money from a payer and gets it to a payee through <b>payment service providers</b> (PSPs like Stripe or Razorpay), card networks or bank rails (UPI, ACH, SWIFT). Its hard requirements are correctness over speed: never charge twice, never lose a payment, and always be able to prove where every rupee is via a <b>double-entry ledger</b> and <b>reconciliation</b>.`,
ex:`A customer taps Pay; the app times out. They tap again. Because both requests carry the same idempotency key, the payment service returns the first attempt’s result and the card is charged once. That night, reconciliation matches every internal ledger entry against the PSP’s settlement file.`,
body:`<h4>The flow of a card payment</h4><ol><li>Checkout creates a <b>payment order</b> (status: created) with an idempotency key.</li><li>The client sends card details straight to the PSP’s hosted page or SDK (so raw card numbers never touch your servers); the PSP returns a token.</li><li>The payment service asks the PSP to <b>authorise</b> (reserve funds); the PSP goes through the card network to the issuing bank.</li><li>Later, <b>capture</b> (actually take the money) — immediately or when goods ship.</li><li><b>Settlement</b>: money moves between banks in batches, usually a day or more later.</li><li>The PSP notifies you by webhook; you update status and ledger.</li></ol>
<h4>Never charge twice, never lose a payment</h4><ul><li><b>Idempotency keys</b> on every external call and API; store request → result.</li><li>A <b>state machine</b> per payment (created → authorised → captured → refunded/failed) with conditional transitions.</li><li><b>Retries</b> with backoff for transient errors only; unknown outcomes (timeouts) are resolved by querying the PSP, not by blindly retrying.</li><li><b>Outbox / CDC</b> so state changes and the events about them can’t diverge.</li><li>Exactly-once is achieved as at-least-once delivery plus idempotent processing.</li></ul>
<h4>The ledger</h4><ul><li><b>Double-entry</b>: every movement is two (or more) entries that sum to zero — debit the customer’s account, credit the merchant’s. The books always balance.</li><li>Append-only: never update or delete; corrections are new reversing entries.</li><li>Balances are derived from entries (with snapshots for speed).</li><li><b>Hotspot accounts</b> (a merchant receiving thousands of payments a second) serialise writes on one row: split into sub-accounts, batch entries, or buffer and post asynchronously.</li></ul>
<h4>Reconciliation</h4><p>Systems disagree: webhooks get lost, PSPs time out, banks reverse payments. Daily (or continuous) jobs compare internal ledgers, PSP reports and bank statements, flag mismatches and fix them automatically or via an operations queue. It’s the final safety net, and it’s not optional.</p>
<h4>Other pieces</h4><ul><li><b>Wallets</b>: stored balance in your own ledger; top-ups and spends are ledger entries.</li><li><b>UPI</b>: the payer’s app (PSP) → NPCI switch → the payer’s and payee’s banks; a virtual address (name@bank) instead of account numbers; real-time, push-based; collect requests and QR codes.</li><li><b>Fraud and risk</b>: scoring before authorisation, velocity limits, 3-D Secure.</li><li><b>Compliance</b>: PCI DSS (tokenise to stay out of scope), KYC, audit trails, data residency (RBI requires payment data in India).</li><li><b>Payouts</b>: batching transfers to sellers, with retries and reconciliation of their own.</li></ul>`,
pit:[`Retrying a timed-out charge without checking its status first.`,`Storing balances as a mutable number with no entries behind it.`,`Skipping reconciliation because “the webhooks work”.`],
say:`“Every charge carries an idempotency key and moves through a strict state machine; money movements are double-entry ledger records, and a daily job reconciles us against the PSP’s settlement files.”`,
links:[[`Airbnb: avoiding double payments in a distributed payments system`,`https://medium.com/airbnb-engineering/avoiding-double-payments-in-a-distributed-payments-system-2981f6b070bb`],[`Stripe: designing robust and predictable APIs with idempotency`,`https://stripe.com/blog/idempotency`],[`Unified Payments Interface (Wikipedia)`,`https://en.wikipedia.org/wiki/Unified_Payments_Interface`]]},

{id:'low-latency',nw:1,cat:'Patterns',t:'Low-latency systems: stock exchanges and matching engines',sum:'Designing for microseconds, where the usual web toolkit is too slow.',
def:`Some systems measure latency in microseconds: stock exchanges, trading, ad auctions, games. They avoid network hops, locks, garbage-collection pauses and disk waits in the hot path, often running the core logic <b>single-threaded, in memory, on a sequenced stream of events</b>.`,
ex:`An exchange’s matching engine receives a buy order for 100 shares at ₹2,500. In under 50 microseconds it checks the order book in memory, matches against the best sell orders, emits trade events and updates the book, all on one thread with no locks.`,
body:`<h4>Core components of an exchange</h4><ul><li><b>Gateway</b>: brokers connect (FIX protocol), orders are validated and risk-checked (enough balance? within limits?).</li><li><b>Sequencer</b>: stamps every inbound order with a sequence number and writes it to a log. This total order makes the system deterministic and replayable.</li><li><b>Matching engine</b>: one per instrument (or shard of instruments). Keeps the <b>order book</b>: buy and sell price levels, each a FIFO queue. Matches by price, then time.</li><li><b>Market data publisher</b>: broadcasts trades and book updates (often UDP multicast) to everyone at the same time.</li><li><b>Downstream</b>: clearing, settlement, reporting, read asynchronously from the event log.</li></ul>
<h4>Techniques</h4><ul><li><b>Single-threaded hot path</b>: no locks or contention; one core can do millions of operations per second (the LMAX architecture).</li><li><b>Ring buffers</b> (LMAX Disruptor) to pass events between threads without locks.</li><li><b>Event sourcing for durability</b>: state lives in memory; durability comes from the replicated input log. A crash is recovered by replaying the log onto a hot standby that’s already doing so.</li><li><b>Avoid GC pauses</b>: preallocate and reuse objects, or use C++/Rust; tune or avoid the JVM collector.</li><li><b>Kernel bypass</b> networking (DPDK, Solarflare), CPU pinning, NUMA awareness, busy-polling instead of sleeping.</li><li><b>Co-location</b>: traders rent racks next to the exchange; equal cable lengths for fairness.</li><li>Measure <b>tail latency</b> (p99.9) and jitter, not averages.</li></ul>
<h4>Where these ideas show up elsewhere</h4><p>Ad-bidding (100 ms deadline including the network), multiplayer game servers (tick loops), real-time fraud scoring, high-frequency counters. The general lesson: put the state next to the computation, keep the hot path simple and sequential, and push everything else off it.</p>`,
pit:[`Putting a database call or lock in the matching path.`,`Measuring averages instead of tail latency.`,`Splitting one instrument’s order book across machines.`],
say:`“Orders are sequenced into a replicated log; a single-threaded in-memory matching engine per instrument consumes it, and a hot standby replays the same log to take over instantly.”`,
links:[[`Martin Fowler: The LMAX Architecture`,`https://martinfowler.com/articles/lmax.html`],[`LMAX Disruptor`,`https://lmax-exchange.github.io/disruptor/`],[`Order book (Wikipedia)`,`https://en.wikipedia.org/wiki/Order_book`]]},

{id:'email',nw:1,cat:'Patterns',t:'How email works: SMTP, MX records, SPF, DKIM and DMARC',sum:'Sending and receiving email at scale, and staying out of spam folders.',
def:`Email is delivered by <b>SMTP</b> between mail servers. A domain’s <b>MX records</b> say which servers accept its mail. Receivers judge trust with <b>SPF</b> (which servers may send for a domain), <b>DKIM</b> (a cryptographic signature on the message) and <b>DMARC</b> (the domain’s policy when those checks fail).`,
ex:`Your app sends an OTP email via Amazon SES. Gmail checks the sending IP against your SPF record, verifies the DKIM signature with the public key in your DNS, sees DMARC passes, and drops it in the inbox instead of spam.`,
body:`<h4>The path of a message</h4><ol><li>The sender’s client submits to its outgoing server (SMTP, port 587, authenticated).</li><li>That server looks up the recipient domain’s <b>MX</b> record in DNS.</li><li>It connects to the recipient’s mail server over SMTP (port 25, usually with STARTTLS) and hands over the message.</li><li>The receiver runs spam, malware, SPF/DKIM/DMARC checks and stores it in the mailbox.</li><li>The recipient’s client reads it via <b>IMAP</b> (synced, stays on the server) or POP3 (downloaded), or the provider’s own API.</li></ol>
<h4>Deliverability</h4><ul><li><b>SPF</b>: a DNS TXT record listing allowed sending servers.</li><li><b>DKIM</b>: the sender signs headers and body with a private key; the public key is in DNS.</li><li><b>DMARC</b>: tells receivers to reject, quarantine or allow failing mail and to send reports.</li><li>Sender <b>reputation</b>: warm up new IPs slowly, keep bounce and complaint rates low, honour unsubscribes (one-click), separate transactional from marketing traffic.</li></ul>
<h4>Designing an email sending platform (Mailchimp, SES)</h4><ul><li>API accepts sends → queue → template rendering workers → per-domain rate-limited senders (Gmail and Yahoo throttle) → SMTP.</li><li>Handle bounces (hard: stop sending; soft: retry), complaints and unsubscribes with suppression lists.</li><li>Track opens (pixel) and clicks (redirect links) as events into analytics.</li><li>Priority queues so OTPs aren’t stuck behind a 10-million-recipient campaign.</li></ul>
<h4>Designing a mailbox service (Gmail)</h4><ul><li>Messages stored once per mailbox (or deduplicated attachments in object storage); metadata in a wide-column store partitioned by user.</li><li>Search via a per-user inverted index.</li><li>Labels/threads as metadata; push to clients via long-lived connections; spam filtering with ML at ingest.</li></ul>`,
pit:[`Sending marketing and OTP mail from the same IP and domain.`,`No bounce handling, which wrecks sender reputation.`,`Sending synchronously inside the web request.`],
say:`“Transactional mail goes through a separate high-priority queue and sending domain with SPF, DKIM and DMARC set; bounces and complaints feed a suppression list.”`,
links:[[`DMARC.org overview`,`https://dmarc.org/overview/`],[`DomainKeys Identified Mail (Wikipedia)`,`https://en.wikipedia.org/wiki/DomainKeys_Identified_Mail`],[`Gmail email sender guidelines`,`https://support.google.com/a/answer/81126`]]},

{id:'papers',nw:1,cat:'Real-world systems',t:'The classic papers, distilled',sum:'GFS, MapReduce, Bigtable, Dynamo, Chubby, ZooKeeper, Kafka, Spanner and LSM trees in a page.',
def:`A handful of papers from Google, Amazon, LinkedIn and others defined how large systems are built. Most interview “deep dive” ideas trace back to them. You don’t need to memorise them; you need each one’s core idea and the trade-off it made.`,
ex:`When an interviewer asks how Cassandra stays available during a network split, the answer is the Dynamo paper: consistent hashing, sloppy quorums, hinted handoff, vector clocks and read repair, choosing availability over consistency.`,
body:`<h4>Storage and processing</h4><ul>
<li><b>Google File System (2003)</b>: huge files in 64 MB chunks, triple-replicated; one master holds metadata in memory; clients stream data directly from chunk servers; optimised for appends and big sequential reads. → HDFS.</li>
<li><b>MapReduce (2004)</b>: express a computation as map (emit key-value pairs) and reduce (combine per key); the framework handles splitting, scheduling near the data, shuffling and re-running failed tasks. → Hadoop, then Spark (in-memory, faster).</li>
<li><b>Bigtable (2006)</b>: a sparse, sorted map of (row, column, timestamp) → value; tables split into tablets by row range; LSM storage (memtable + SSTables) on GFS; Chubby for coordination. → HBase, Cassandra’s data model.</li>
<li><b>The LSM-tree (1996)</b>: buffer writes in memory and merge sorted runs on disk, turning random writes into sequential ones. → RocksDB, LevelDB, Cassandra.</li></ul>
<h4>Availability and coordination</h4><ul>
<li><b>Dynamo (2007)</b>: Amazon’s always-writable cart store. Consistent hashing with virtual nodes, N/R/W quorums, sloppy quorums with hinted handoff, vector clocks for conflicts resolved by the application, Merkle-tree anti-entropy, gossip membership. → Cassandra, Riak, DynamoDB’s ideas.</li>
<li><b>Chubby (2006)</b>: a Paxos-replicated lock service and small file store for coarse-grained locks and leader election; clients cache with leases.</li>
<li><b>ZooKeeper (2010)</b>: open coordination service with a file-tree API, watches, ephemeral and sequential nodes; ZAB protocol for ordered, replicated updates. Used for leader election, config and membership (Kafka used it until KRaft).</li>
<li><b>Paxos (1998) and Raft (2014)</b>: consensus among replicas that tolerates minority failures; Raft was designed to be understandable. → etcd, Consul, CockroachDB.</li></ul>
<h4>Streams and global databases</h4><ul>
<li><b>Kafka (2011)</b>: a partitioned, append-only log; consumers track their own offsets; sequential I/O and OS page cache make it fast; retention enables replay.</li>
<li><b>Spanner (2012)</b>: globally distributed SQL with external consistency; TrueTime (GPS + atomic clocks) bounds clock uncertainty, and commits wait out that uncertainty; Paxos per shard.</li>
<li><b>Dapper (2010)</b>: Google’s distributed tracing with sampled trace and span IDs. → Zipkin, Jaeger, OpenTelemetry.</li></ul>
<h4>Patterns you can reuse from them</h4><p>Separate the control plane (metadata, small, strongly consistent) from the data plane (bulk, scalable); move computation to data; append-only logs as the source of truth; quorums for tunable consistency; leases to bound uncertainty.</p>`,
pit:[`Saying “Cassandra is like Bigtable” without noting it’s Dynamo’s distribution plus Bigtable’s data model.`,`Citing Spanner without TrueTime’s cost: commit-wait latency.`],
say:`“This is the Dynamo trade-off: leaderless replication with quorums so writes always succeed, and conflict resolution pushed to the application.”`,
links:[[`Dynamo: Amazon’s highly available key-value store`,`https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf`],[`MapReduce (Google, 2004)`,`https://static.googleusercontent.com/media/research.google.com/en//archive/mapreduce-osdi04.pdf`],[`Bigtable (Google, 2006)`,`https://static.googleusercontent.com/media/research.google.com/en//archive/bigtable-osdi06.pdf`],[`Spanner (Google, 2012)`,`https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf`]]},

{id:'case-studies',nw:1,cat:'Real-world systems',t:'Lessons from real architectures',sum:'What Discord, Slack, Netflix, Airbnb, Figma, Stack Overflow and others actually did.',
def:`Engineering blogs show how real companies solved the problems interviews ask about. The recurring lesson: start simple, measure, and change the architecture only when a specific limit is hit.`,
ex:`Stack Overflow served millions of developers for years from a small number of powerful servers running a monolith with SQL Server and heavy caching — proof that the right architecture is the one that fits your load, not the most distributed one.`,
body:`<h4>Storage at scale</h4><ul>
<li><b>Discord: trillions of messages.</b> Moved from MongoDB to Cassandra, then to ScyllaDB. Messages partitioned by (channel, time bucket) so one channel’s history is contiguous. Hot partitions from busy channels were tamed with a Rust “data service” layer that coalesces identical concurrent reads into one database query.</li>
<li><b>Figma: scaling Postgres 100×.</b> Started on one Postgres; added replicas and vertical partitioning (separate databases per table group); then built horizontal sharding on top of Postgres with a proxy that routes queries by shard key — rather than migrating to a new database.</li>
<li><b>Instagram</b> (early): sharded Postgres with logical shards mapped to physical servers, and IDs that embed time and shard number.</li></ul>
<h4>Real-time</h4><ul>
<li><b>Slack: the journey of a message.</b> Clients hold WebSocket connections to gateway servers; channel servers (consistent-hashed by channel) fan messages out to the gateways of subscribed users; presence and other state handled by dedicated services.</li>
<li><b>WhatsApp</b> (early): Erlang servers holding millions of connections each, with a tiny team — choosing the right runtime for massive concurrent connections.</li>
<li><b>Netflix push messaging</b>: persistent connections (Zuul Push) plus a registry of which server holds each device’s connection.</li></ul>
<h4>Media and reads</h4><ul>
<li><b>Netflix</b>: its own CDN (Open Connect appliances inside ISPs) serves video; EVCache (memcached-based) caches heavily across regions; microservices with resilience patterns (timeouts, circuit breakers, fallbacks) and chaos engineering.</li>
<li><b>YouTube / Canva uploads</b>: resumable chunked uploads straight to object storage, then asynchronous processing pipelines.</li>
<li><b>Twitter “For You”</b>: candidate sourcing from several sources, a heavy ranker (neural network) on ~1,500 candidates, then filters and mixing — within about 1.5 seconds.</li></ul>
<h4>Money and correctness</h4><ul>
<li><b>Airbnb</b>: avoided double payments with an idempotency library: every payment step is split into pre-RPC (record intent), RPC and post-RPC (record result) phases with retries that are safe to repeat.</li>
<li><b>Stripe</b>: idempotency keys on every mutating API, and versioned APIs that keep years-old integrations working.</li></ul>
<h4>Architecture evolution</h4><ul>
<li><b>Airbnb, Uber, Twitter</b> all started as monoliths and moved to services as teams grew; Uber later grouped hundreds of microservices into “domains” to tame complexity.</li>
<li><b>Amazon Prime Video</b> moved one monitoring workload from serverless microservices back to a single process and cut its cost by about 90%.</li>
<li><b>Shopify</b> chose a modular monolith over microservices.</li></ul>
<p><b>Takeaway for interviews</b>: quoting one real system (“Discord partitions messages by channel and time bucket”) shows depth, as long as you explain why it fits the problem in front of you.</p>`,
pit:[`Copying a FAANG architecture for a system with 1/1000th of the load.`,`Name-dropping a company without the reason behind its choice.`],
say:`“Like Discord, I’d partition messages by channel and a time bucket, so a channel’s recent history is one partition read and old buckets never grow unbounded.”`,
links:[[`Discord: how Discord stores trillions of messages`,`https://discord.com/blog/how-discord-stores-trillions-of-messages`],[`Slack: real-time messaging`,`https://slack.engineering/real-time-messaging/`],[`Figma: how the databases team lived to tell the scale`,`https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/`],[`ByteByteGo System Design 101: real-world case studies`,`https://github.com/ByteByteGoHq/system-design-101`]]}
]);
(function(){
const G=window.HLD_GUIDE||[];
const numbers={id:'g-numbers',t:'Numbers every engineer should know: latency and powers of two',html:`<p>These tables (popularised by Jeff Dean and the System Design Primer) let you reason about speed and size without a calculator. Learn the shape, not every digit: memory is ~1,000× faster than an SSD, which is ~1,000× faster than a round trip across an ocean.</p>
<h4>Latency</h4><table><tr><th>Operation</th><th>Time</th><th>What it means</th></tr>
<tr><td>L1 cache reference</td><td>0.5 ns</td><td>Effectively free</td></tr>
<tr><td>Branch mispredict</td><td>5 ns</td><td></td></tr>
<tr><td>L2 cache reference</td><td>7 ns</td><td></td></tr>
<tr><td>Mutex lock/unlock</td><td>25 ns</td><td>Uncontended locks are cheap; contention isn’t</td></tr>
<tr><td>Main memory reference</td><td>100 ns</td><td>In-process cache lookups</td></tr>
<tr><td>Compress 1 KB (fast codec)</td><td>~3–10 µs</td><td>Compression is nearly always worth it</td></tr>
<tr><td>Send 1 KB over 1 Gbps</td><td>10 µs</td><td></td></tr>
<tr><td>Random 4 KB read from SSD</td><td>~100–150 µs</td><td>An uncached database row</td></tr>
<tr><td>Read 1 MB sequentially from memory</td><td>~250 µs</td><td></td></tr>
<tr><td>Round trip inside one data centre</td><td>~500 µs</td><td>A Redis call costs ~0.5 ms, mostly network</td></tr>
<tr><td>Read 1 MB sequentially from SSD</td><td>~1 ms</td><td></td></tr>
<tr><td>HDD seek</td><td>~10 ms</td><td>Why random disk I/O is avoided</td></tr>
<tr><td>Read 1 MB over 1 Gbps</td><td>~10 ms</td><td></td></tr>
<tr><td>Read 1 MB sequentially from HDD</td><td>~20–30 ms</td><td></td></tr>
<tr><td>Round trip California → Netherlands → California</td><td>~150 ms</td><td>Why global apps need regions and CDNs</td></tr></table>
<h4>Powers of two</h4><table><tr><th>Power</th><th>Exact</th><th>Approx</th><th>Size</th></tr>
<tr><td>2<sup>10</sup></td><td>1,024</td><td>1 thousand</td><td>1 KB</td></tr>
<tr><td>2<sup>16</sup></td><td>65,536</td><td>65 thousand</td><td>64 KB (max ports per IP)</td></tr>
<tr><td>2<sup>20</sup></td><td>1,048,576</td><td>1 million</td><td>1 MB</td></tr>
<tr><td>2<sup>30</sup></td><td>1,073,741,824</td><td>1 billion</td><td>1 GB</td></tr>
<tr><td>2<sup>32</sup></td><td>4,294,967,296</td><td>4 billion</td><td>4 GB (IPv4 addresses, 32-bit int range)</td></tr>
<tr><td>2<sup>40</sup></td><td>≈1.1 × 10<sup>12</sup></td><td>1 trillion</td><td>1 TB</td></tr>
<tr><td>2<sup>50</sup></td><td>≈1.1 × 10<sup>15</sup></td><td>1 quadrillion</td><td>1 PB</td></tr>
<tr><td>2<sup>63</sup></td><td>≈9.2 × 10<sup>18</sup></td><td></td><td>Max signed 64-bit ID</td></tr></table>
<h4>Handy sizes</h4><ul><li>A character: 1 byte (ASCII) to 4 bytes (UTF-8 emoji). A tweet: ~300 bytes with metadata.</li><li>A UUID: 16 bytes (36 as text). A 64-bit ID: 8 bytes.</li><li>A compressed photo: 200 KB–2 MB. A minute of 1080p video: ~50–100 MB. A minute of compressed audio: ~1 MB.</li><li>Base62 with 7 characters: 62<sup>7</sup> ≈ 3.5 trillion codes (enough for any URL shortener).</li></ul>
<h4>Using them</h4><ul><li>A request needing 10 sequential database round trips spends ~5 ms just waiting on the network: batch them.</li><li>A user in Mumbai calling a server in Virginia pays ~200 ms per round trip before any work: put a region or CDN near them.</li><li>Anything served from memory is ~100× cheaper than from SSD: that’s the whole argument for caching.</li></ul>`};
const reading={id:'g-reading',t:'Where to read next: a map of the best free resources',html:`<p>The concepts and this guide cover the material of the four most popular free system design repositories. Use them for a second explanation, more diagrams and more practice questions.</p>
<ul class="gread"><li><a href="https://github.com/donnemartin/system-design-primer" target="_blank" rel="noopener"><b>The System Design Primer</b></a> (donnemartin) — the classic. Best for: the step-by-step interview method, worked solutions (Pastebin, Twitter, web crawler, Mint, social graph, key-value cache, scaling to millions on AWS), the latency and powers-of-two tables and Anki flashcards.</li>
<li><a href="https://github.com/karanpratapsingh/system-design" target="_blank" rel="noopener"><b>System Design</b></a> (Karan Pratap Singh) — a structured book in five chapters: networking (IP, OSI, DNS, load balancing, clustering, caching, CDN, proxies), databases (replication, indexes, normalisation, ACID/BASE, CAP/PACELC, transactions, sharding, consistent hashing, federation), architecture (N-tier, brokers, queues, pub/sub, ESB, microservices, EDA, event sourcing, CQRS, API gateway, REST/GraphQL/gRPC, geohashing, circuit breakers, rate limiting, service discovery, SLAs, disaster recovery, containers, OAuth/OIDC, SSO, TLS), plus full case studies of a URL shortener, WhatsApp, Twitter, Netflix and Uber.</li>
<li><a href="https://github.com/ashishps1/awesome-system-design-resources" target="_blank" rel="noopener"><b>Awesome System Design Resources</b></a> (Ashish Pratap Singh) — a curated index: concept articles, a list of the top trade-offs, easy/medium/hard interview problems, must-read engineering blog posts and the classic distributed-systems papers.</li>
<li><a href="https://github.com/ByteByteGoHq/system-design-101" target="_blank" rel="noopener"><b>System Design 101</b></a> (ByteByteGo) — hundreds of one-page visual explainers: APIs and protocols, databases, caching, payments, security, DevOps, cloud and real-world case studies. Best for quick visual revision before an interview.</li></ul>
<h4>A study plan using them</h4><ol><li>Read the Concepts here in order; open the matching chapter in Karan’s book when you want another angle.</li><li>Learn this guide’s framework, then read the Primer’s worked solutions to see it applied.</li><li>Practise in the playground; for each design, skim the matching ByteByteGo visual and one real engineering blog post from the “Lessons from real architectures” topic.</li><li>The week before interviews: the latency table, the trade-offs topic and the checklist.</li></ol>`};
const i=G.findIndex(s=>s.id==='g-estimate');G.splice(i+1,0,numbers);
const j=G.findIndex(s=>s.id==='g-check');G.splice(j,0,reading);
window.HLD_GUIDE=G;
})();
window.HLD_SCEN+=`shopify|Store builder (like Shopify)|lookup|H|read money search auth global|30|2|2000|Let millions of merchants run their own online store on shared infrastructure.
graph-search|Social graph search (like Facebook)|search|H|graph search read|10|1|500|Answer queries like “friends of friends who live in Pune and like cricket”.
find-my|Device finder (like AirTag / Find My)|geo|M|geo ids auth|5|20|200|Locate lost devices from encrypted location reports sent by nearby phones.
i18n|Translation and localisation platform|lookup|M|read global internal|50|0.2|300|Serve UI text in 40 languages with instant updates and per-locale formats.
dfs|Distributed file system (like GFS / HDFS)|files|H|files leader internal strong|20|10|65536|Store petabytes as huge replicated chunks for batch processing.
sso-idp|Single sign-on identity provider (like Okta)|infra|H|auth strong global|20|2|1000|Log users in once and issue signed tokens for hundreds of apps.
authz|Permission service (like Google Zanzibar)|infra|H|auth graph read global|200|2|100|Answer “can user X edit document Y?” in milliseconds for every product.
`;
