---
title: How does EasyTV reserve, settle and refund credits for a generation task?
description: EasyTV deducts the estimated credits from the user's lots when a task is created, settles at the same amount on success, and returns the credits as a new lot on failure or cancellation. This post covers the two tables, the transaction boundary of each step, and why a refund never happens twice.
category: engineering
tags: [credits, billing, task queue]
date: 2026-12-14
updated: 2026-12-14
---

EasyTV reserves by deducting. When a task is created, the backend estimates its cost from the model price and takes that amount out of the balance straight away. A successful task settles at the same amount. A failed or cancelled task gets the credits back as a new lot. There is no separate "frozen balance": the balance a user sees has already dropped by the time the request returns.

This post is for people who need to read or change the billing code in `easytv-api`. The implementation lives in `model/points.go` and `service/billing.go`.

## Key points

- Credits are recorded as lots (`point_lot`). The balance is the sum of what remains in unexpired lots, and spending takes from the lot that expires first.
- The ledger table `point_log` is append-only, with the types `grant`, `freeze`, `settle`, `unfreeze`, `expire` and `adjust`.
- The reserved amount is stored on the task row in `points_frozen`, and the paying account in `payer_id`.
- On success the settled amount equals the reserved amount, and the `settle` ledger entry has an amount of 0.
- A refund is a new lot with source `refund`, valid for 365 days. It does not go back into the lot it came from.

## Two tables: lots and the ledger

| Table | One row is | Key columns |
| --- | --- | --- |
| `point_lot` | One credit grant | `source`, `points`, `remaining`, `expires_at` |
| `point_log` | One balance change | `type`, `amount` (positive in, negative out), `balance_after`, `biz_no` |

Lots come from monthly membership grants, add-ons, credit packs, the new-user gift, admin adjustments and task refunds. Each lot has its own expiry, so the balance is not a number on the user row. It is a sum.

A deduction runs inside a transaction. It locks every unexpired lot of that user that still has credits, then takes from them in order of `expires_at`, then `id`. If the total is short, it returns an insufficient-credits error stating how many more are needed, and no lot is touched.

## Three steps

| Step | When | Lots | Ledger | Task row |
| --- | --- | --- | --- | --- |
| Reserve | Task created | Deducted, earliest expiry first | `freeze`, negative amount | Sets `points_frozen` and `payer_id` |
| Settle | Task succeeds | Unchanged | `settle`, amount 0 | `cost_points` = `points_frozen` |
| Refund | Failure, cancellation, timeout | A new `refund` lot | `unfreeze`, positive amount | `points_frozen` set to 0 |

**Reserve.** The server recomputes the amount from `model_price`: video is duration times unit price, while images, text and speech are priced per image or per call. The estimate shown in the frontend is only a preview. A model with no price is rejected and no task is created. When a video request asks for automatic duration, the reservation uses the longest duration tier that model declares, or 15 seconds if it declares none.

In a team space the payer is the team owner. If the member has a monthly limit, the reserve transaction first locks the member row, then compares the limit against "settled this month plus reservations of tasks still in progress". Counting in-progress tasks closes the gap where a second task could pass the check before the first one finishes.

**Settle.** The status update carries a precondition: only a task still in `pending` or `running` can be marked as succeeded. For media tasks, inserting the asset and marking the task succeeded happen in one transaction. If the task has already been cancelled or timed out, its credits are already refunded, so the whole transaction rolls back and the caller deletes the file it just stored. A refunded task can never leave a result in the asset library.

**Refund.** Marking the task failed or cancelled and returning the credits commit in the same transaction.

## Why a refund never happens twice

A failure callback, a user cancellation and the timeout sweep can all try to refund the same task. Idempotency comes from one conditional update on the task row:

```sql
UPDATE generation_task SET points_frozen = 0
WHERE id = ? AND points_frozen > 0
```

Only the call whose update affects a row grants the refund lot. Every other call does nothing.

A background job that runs every 2 minutes acts as a safety net:

1. It first refunds tasks that are already failed or cancelled but still have `points_frozen` above 0.
2. It then fails and refunds tasks that have been stuck too long. The thresholds are `TASK_PENDING_TIMEOUT_MINUTES` and `TASK_RUNNING_TIMEOUT_MINUTES`, 15 and 30 minutes by default.

A few task types refund part of the reservation based on actual usage. Agent runs settle by the number of rounds actually used, and speech-to-subtitle settles by the audio length the server measured. The mechanism is the same: `points_frozen` goes down by the difference, and the difference becomes a refund lot.

## Things to watch

- **Refunded credits get a new expiry.** The refund is a fresh lot valid for 365 days, unrelated to the expiry of the original lot. Account for this if you change validity rules.
- **Ordinary generation tasks are not trued up to actual usage.** The estimate is the settlement. For models the upstream bills by usage, the price has to be converted to per call, per image or per second at import time.
- **Media tasks already handed to the model cannot be cancelled.** Once an image, video or audio task is `running` or has a gateway task ID, cancellation is refused and nothing is refunded. A task still queued locally can be cancelled and refunded. Text tasks can be cancelled in either state.
- **The `settle` entry is written outside the main transaction.** It is a zero-amount audit record. Reconcile against `cost_points` on the task row and the `freeze` and `unfreeze` entries instead.

After changing billing logic, run `EASYTV_LIVE_DB=1 go test ./tests -run TestLiveBillingFlow` against a test database to exercise fulfilment, reservation and refund end to end.

## FAQ

### Why not keep a separate frozen balance?

Deducting directly is simpler, and the available and frozen figures can never drift apart. The cost is that users see a lower balance while a task is running, and get the credits back as a new lot if it fails.

### Do refunded credits return to the original lot?

No. The refund is a new lot with source `refund`, valid for 365 days, recorded with an `unfreeze` ledger entry.

### Can two simultaneous requests push the balance below zero?

No. The deduction locks the user's lots inside a transaction, so concurrent requests queue up. If the total is short, the request fails with an insufficient-credits error and nothing is partially deducted.

### When a team member generates, whose ledger is it?

The team owner's. Both the reservation and the refund land on the owner's lots, and the reason on the reservation entry notes which member started the task.

## Summary

Task billing in EasyTV is three steps: reserve on creation, settle at the same amount on success, and refund as a new lot on failure or cancellation, with idempotency guarded by `points_frozen` on the task row. Field meanings and pricing rules are in [Billing and payments](/docs/billing), and task states and cancellation rules are in [Generation tasks](/docs/api-task).
