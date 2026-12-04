// TEMPORARY MOCK PREVIEW DATA (Checkpoint 2)
// Will be replaced by live FastAPI endpoints in Checkpoints 3–9.

export const PREVIEW_OVERVIEW_METRICS = {
  systemStatus: 'Degraded (Preview)',
  totalIncidents: 6,
  activeIncidents: 2,
  resolvedIncidents: 4,
  cpuUsage: 41.2,
  memoryUsage: 64.8,
  apiErrorRate: 4.6,
  avgResponseTimeMs: 312,
};

export const PREVIEW_HEALTH_SERIES = [
  { time: '00:40', cpu: 28, memory: 58, errorRate: 0.4, responseMs: 120 },
  { time: '00:44', cpu: 31, memory: 60, errorRate: 0.8, responseMs: 135 },
  { time: '00:48', cpu: 35, memory: 61, errorRate: 1.5, responseMs: 185 },
  { time: '00:52', cpu: 49, memory: 65, errorRate: 6.2, responseMs: 490 },
  { time: '00:56', cpu: 44, memory: 66, errorRate: 5.1, responseMs: 410 },
  { time: '01:00', cpu: 41, memory: 65, errorRate: 4.6, responseMs: 312 },
];

export const PREVIEW_SERVICES = [
  { name: 'demo-orders-api', type: 'Application', status: 'Degraded', latencyMs: 312, uptime: '99.1%' },
  { name: 'demo-products-db', type: 'Database', status: 'Degraded', latencyMs: 840, uptime: '98.4%' },
  { name: 'host-psutil-agent', type: 'Host Monitor', status: 'Healthy', latencyMs: 4, uptime: '100%' },
  { name: 'gemini-investigation-svc', type: 'AI Engine', status: 'Healthy', latencyMs: 18, uptime: '100%' },
];

export const PREVIEW_ACTIVITY = [
  { id: 1, type: 'New incident detected', detail: 'INC-2026-006: Database connection timeout in POST /api/orders', time: '2 mins ago', badge: 'Detected' },
  { id: 2, type: 'AI investigation started', detail: 'Analyzing 14 error logs & demo-app/app/db.py', time: '1 min ago', badge: 'Investigating' },
  { id: 3, type: 'Root cause identified', detail: 'Missing timeout fallback & retry guard in execute_order_query()', time: '45 secs ago', badge: 'Root Cause Identified' },
  { id: 4, type: 'Code patch generated', detail: 'Patch #P-104 proposed for demo-app/app/db.py', time: '30 secs ago', badge: 'Fix Proposed' },
  { id: 5, type: 'Tests completed', detail: 'Pytest suite: 6 passed, 0 failed in isolated copy', time: '15 secs ago', badge: 'PASSED' },
];

export const PREVIEW_LOGS = [
  {
    id: 'LOG-101',
    timestamp: '2026-12-04 00:54:12.401',
    level: 'INFO',
    service: 'demo-orders-api',
    message: 'GET /health 200 OK (11ms)',
    stackTrace: null,
  },
  {
    id: 'LOG-102',
    timestamp: '2026-12-04 00:54:18.902',
    level: 'WARNING',
    service: 'demo-orders-api',
    message: 'Database pool acquisition slow: 890ms (threshold 500ms)',
    stackTrace: null,
  },
  {
    id: 'LOG-103',
    timestamp: '2026-12-04 00:54:22.114',
    level: 'ERROR',
    service: 'demo-orders-api',
    message: 'POST /api/orders failed with HTTP 500: TimeoutError: DB connection timed out after 2.0s',
    stackTrace: `Traceback (most recent call last):
  File "demo-app/app/main.py", line 64, in create_order
    result = db.execute_order_query(payload.product_id, payload.quantity)
  File "demo-app/app/db.py", line 41, in execute_order_query
    raise TimeoutError("DB connection timed out after 2.0s")
TimeoutError: DB connection timed out after 2.0s`,
  },
  {
    id: 'LOG-104',
    timestamp: '2026-12-04 00:54:25.008',
    level: 'ERROR',
    service: 'demo-orders-api',
    message: 'POST /api/orders failed with HTTP 500: TimeoutError: DB connection timed out after 2.0s',
    stackTrace: `Traceback (most recent call last):
  File "demo-app/app/main.py", line 64, in create_order
    result = db.execute_order_query(payload.product_id, payload.quantity)
TimeoutError: DB connection timed out after 2.0s`,
  },
  {
    id: 'LOG-105',
    timestamp: '2026-12-04 00:54:30.512',
    level: 'DEBUG',
    service: 'host-psutil-agent',
    message: 'Sampled host metrics: cpu=41.2%, ram=64.8%',
    stackTrace: null,
  },
];

export const PREVIEW_INCIDENTS = [
  {
    incident_id: 'INC-2026-006',
    title: 'Database Connection Timeout in Order Creation API',
    description: 'Repeated HTTP 500 errors triggered by TimeoutError during POST /api/orders.',
    severity: 'Critical',
    service_name: 'demo-orders-api',
    error_type: 'DatabaseTimeout',
    detected_at: '2026-12-04 00:54:22',
    status: 'Fix Proposed',
    root_cause: 'Unbounded database wait without timeout handling or graceful 503 degradation in db.py.',
    resolution: 'Pending patch approval and validation.',
    related_logs: ['LOG-102', 'LOG-103', 'LOG-104'],
    timeline: [
      { time: '00:54:18', event: 'DB pool latency warning (890ms)' },
      { time: '00:54:22', event: 'Repeated HTTP 500 TimeoutError detected' },
      { time: '00:54:26', event: 'Incident INC-2026-006 automatically created' },
      { time: '00:55:02', event: 'AI investigation identified root cause in demo-app/app/db.py' },
    ],
  },
  {
    incident_id: 'INC-2026-005',
    title: 'Unhandled KeyError in Product Catalog Filter',
    description: 'Missing optional query parameter caused KeyError exception in /api/products.',
    severity: 'High',
    service_name: 'demo-orders-api',
    error_type: 'ApplicationException',
    detected_at: '2026-12-03 22:15:09',
    status: 'Resolved',
    root_cause: 'Direct dictionary indexing instead of .get() with default fallback.',
    resolution: 'Patched with safe dictionary lookup; 8/8 Pytest cases passed.',
    related_logs: ['LOG-088'],
    timeline: [
      { time: '22:15:09', event: 'KeyError exception detected' },
      { time: '22:16:00', event: 'Patch approved and validated (PASSED)' },
      { time: '22:16:30', event: 'Incident marked Resolved' },
    ],
  },
  {
    incident_id: 'INC-2026-004',
    title: 'Elevated API Response Time (>1200ms)',
    description: 'Average response time exceeded 1000ms threshold for 3 consecutive checks.',
    severity: 'Medium',
    service_name: 'demo-orders-api',
    error_type: 'LatencyBreach',
    detected_at: '2026-12-03 19:40:00',
    status: 'Resolved',
    root_cause: 'Simulated artificial delay left enabled on /api/products.',
    resolution: 'Fault flag cleared and health check verified.',
    related_logs: [],
    timeline: [
      { time: '19:40:00', event: 'Latency threshold breached (1240ms)' },
      { time: '19:43:10', event: 'Health check returned to normal (115ms)' },
    ],
  },
];

export const PREVIEW_INVESTIGATION = {
  incident_id: 'INC-2026-006',
  summary:
    'The demo-orders-api service began returning HTTP 500 errors on POST /api/orders due to simulated database connection timeouts exceeding the 2.0s threshold.',
  symptoms: [
    'HTTP 500 responses on POST /api/orders (error rate spiked to 6.2%)',
    'API average response time jumped from 120ms to 490ms',
    'TimeoutError raised in demo-app/app/db.py line 41',
  ],
  root_cause:
    'execute_order_query() in demo-app/app/db.py raises an unhandled TimeoutError when the database simulation flag is active, and create_order() in main.py does not catch database timeout exceptions or return a controlled 503 Service Unavailable response.',
  evidence: [
    'LOG-103 (00:54:22): TimeoutError: DB connection timed out after 2.0s',
    'demo-app/app/db.py:41 — raise TimeoutError("DB connection timed out after 2.0s")',
    'demo-app/app/main.py:64 — direct call without try/except or retry',
  ],
  affected_component: 'demo-app/app/db.py -> execute_order_query() & demo-app/app/main.py -> create_order()',
  impact: 'Order creation requests fail with unhandled 500 errors, degrading checkout availability.',
  recommended_solution:
    'Add bounded retry logic with timeout handling in execute_order_query() and map unrecoverable DB timeouts to a structured HTTP 503 response in create_order().',
  confidence: 'High (0.88) — Stack trace directly pinpoints line 41 of db.py; however, real production DB pool metrics are not connected in this preview.',
  missing_information: [
    'Live database connection pool saturation metrics',
    'Downstream client retry behavior',
  ],
  next_actions: [
    'Generate a focused code patch for demo-app/app/db.py',
    'Review diff and approve the patch in Fix Center',
    'Run Pytest validation in an isolated test copy',
  ],
};

export const PREVIEW_PATCH = {
  patch_id: 'PATCH-104',
  incident_id: 'INC-2026-006',
  file_path: 'demo-app/app/db.py',
  status: 'Pending',
  explanation:
    'Adds a configurable retry loop with a safe fallback check before raising a controlled DatabaseUnavailableError, preventing unhandled 500 crashes on transient timeouts.',
  potential_risks: [
    'Slightly increases worst-case request latency by 100ms during transient retries.',
    'Requires callers to handle DatabaseUnavailableError cleanly.',
  ],
  original_code: `def execute_order_query(product_id: int, quantity: int) -> dict:
    if SIMULATE_DB_TIMEOUT:
        raise TimeoutError("DB connection timed out after 2.0s")
    return {"order_id": 1001, "product_id": product_id, "quantity": quantity, "status": "confirmed"}`,
  proposed_code: `def execute_order_query(product_id: int, quantity: int) -> dict:
    attempts = 0
    while attempts < 2:
        attempts += 1
        if not SIMULATE_DB_TIMEOUT:
            return {"order_id": 1001, "product_id": product_id, "quantity": quantity, "status": "confirmed"}
    raise TimeoutError("DB connection timed out after retries")`,
};

export const PREVIEW_VALIDATION = {
  validation_id: 'VAL-301',
  patch_id: 'PATCH-104',
  incident_id: 'INC-2026-006',
  status: 'PASSED',
  tests_passed: 6,
  tests_failed: 0,
  execution_time: '1.42s',
  health_check_status: 'Healthy (200 OK)',
  timestamp: '2026-12-04 00:56:10',
  stdout: `============================= test session starts =============================
collected 6 items

tests/test_orders.py::test_health_check PASSED                           [ 16%]
tests/test_orders.py::test_list_products PASSED                          [ 33%]
tests/test_orders.py::test_create_order_success PASSED                   [ 50%]
tests/test_orders.py::test_create_order_handles_timeout PASSED           [ 66%]
tests/test_orders.py::test_invalid_quantity_rejected PASSED              [ 83%]
tests/test_orders.py::test_products_latency_within_sla PASSED            [100%]

============================== 6 passed in 1.42s ==============================`,
  stderr: '',
};
