## Requirements

First establish, in an authorized isolated environment, a distinguishable precondition state and unrelated objects. Independently write out the expectation from the requirements, recording the subject, resource, operation identifier, and old version. Submit through the real entry point, then check the state and associated effects from a trusted read interface, a new session, or authorized business records. Do not take the submitted parameters as-is as the expected receipt, and do not check only the same frontend cache.

Separately cover explicit rejection, repeated triggering, and the case where the operation took effect but the receipt was lost. Who generates the operation ID (idempotency key) and whether a retry reuses the same ID must be stated in the case according to the interface contract and asserted: a retry of the same submission intent reuses the original identifier, a new intent uses a new identifier (see also `FE-API-002`). For asynchronous tasks, distinguish acceptance, execution, and terminal state, and wait for an observable condition within the agreed window. When the terminal state has not been obtained, report only the stage observed. At the end of the test, handle only your own data as authorized.

## Rationale and typical failure consequences

The button may have been disabled only once, yet the server may still receive a retry. The order state may look correct while there is still a risk of duplicate notifications or duplicate deductions.

## Positive example

```text
Isolated sample: A pending review at v4, B pending review at v8. By agreement, approval increments one version and sends exactly one notification
Click approve on A repeatedly → the confirmation service has completed; the test proxy interrupts the receipt
Re-enter → A is approved at v5, B is still pending review at v8
Look up audit and notifications by operation ID → one approval, one notification
```

## Negative example

```text
Intercept approval and return success → wait for the green notice → assert the request was sent
Conclusion: the server approved only once and the notification has been delivered
```

## Exceptions and non-applicability

A pure frontend example can verify buttons, request counts, and recovery state. Without a server or business authorization, limit reporting to the local results actually observed.

## Verification and coverage boundaries

Have the real test service return a sample that is accepted but ultimately rejected, and separately perform a normal approval. If both are judged by the test as approved, check whether only the submission response or the optimistic cache was read.

This repository has no business approval or notification service; the integrating project must provide terminal-state evidence from an isolated environment.
