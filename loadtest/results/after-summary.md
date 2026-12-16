## Load test: after

| Users | Requests/s | Errors | p95 (ms) | p99 (ms) | max (ms) |
|---|---|---|---|---|---|
| 5 | 10.2 | 0.00% | 25 | 364 | 505 |
| 25 | 50.0 | 0.00% | 31 | 401 | 696 |
| 50 | 97.8 | 0.00% | 47 | 829 | 1832 |
| 100 | 78.4 | 0.00% | 3011 | 15600 | 35615 |

p95 per action (ms):

| Users | products_list | product_detail | register | login | order_create | orders_list |
|---|---|---|---|---|---|---|
| 5 | 15 | 12 | 485 | 438 | 52 | 13 |
| 25 | 23 | 20 | 567 | 520 | 45 | 18 |
| 50 | 30 | 25 | 1703 | 985 | 55 | 25 |
| 100 | 527 | 422 | 21636 | 10953 | 790 | 499 |

Slowest action at 100 users: **register** (p95 21636 ms)
