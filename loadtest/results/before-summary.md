## Load test: before

| Users | Requests/s | Errors | p95 (ms) | p99 (ms) | max (ms) |
|---|---|---|---|---|---|
| 5 | 10.0 | 0.00% | 108 | 540 | 689 |
| 25 | 25.4 | 0.00% | 2974 | 10279 | 14788 |
| 50 | 4.8 | 0.00% | 32284 | 39480 | 40562 |
| 100 | 4.6 | 10.12% | 60000 | 60001 | 60007 |

p95 per action (ms):

| Users | products_list | product_detail | register | login | order_create | orders_list |
|---|---|---|---|---|---|---|
| 5 | 35 | 28 | 605 | 662 | 51 | 23 |
| 25 | 2216 | 182 | 14453 | 5269 | 95 | 42 |
| 50 | 8391 | 8516 | 39540 | 10113 | 2584 | 20 |
| 100 | 8499 | 8812 | 60001 | 9551 | 0 | 0 |

Slowest action at 100 users: **register** (p95 60001 ms)
