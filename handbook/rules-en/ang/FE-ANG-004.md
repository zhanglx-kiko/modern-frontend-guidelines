## Requirements

When a child component can directly adjust the current value, declare that value with `model`. If the parent component holds a writable signal, pass the signal itself in the two-way binding. Ordinary one-way inputs still read their current value. Writes requiring confirmation use an explicit action output, avoiding interpreting every model change as a submission.

`model` already provides the corresponding `Change` output; do not define another event with the same name. If the parent needs to veto changes, use a read-only `input` together with an `output` expressing intent, letting the parent decide the new value.

## Rationale and typical failure consequences

Placing a function call that reads a signal in the two-way assignment target may cause template compilation errors. Connecting the same write command to both model changes and the confirm button means the user has already triggered a side effect just by trying a different quantity.

## Positive example

The following control only changes the draft quantity. The parent wires it up with `<app-count [(quantity)]="draft" (confirmed)="reserve($event)" />`, where `draft` is a writable signal with an initial value of 1.

```ts
import { Component, model, output } from '@angular/core';

@Component({
  selector: 'app-count',
  template: `
    <button type="button" (click)="increment()">增加一件</button>
    <span>待预留 {{ quantity() }} 件</span>
    <button type="button" (click)="confirmed.emit(quantity())">确认预留</button>
  `
})
export class CountControl {
  readonly quantity = model.required<number>();
  readonly confirmed = output<number>();

  increment(): void {
    this.quantity.update((value) => value + 1);
  }
}
```

增加一件 adds one item. 待预留 shows how many items to reserve, and 确认预留 confirms the reservation.

## Negative example

This binding can pass template checking, but adjusting and then confirming sends the reservation intent to the parent twice.

```html
<app-count [(quantity)]="draft" (quantityChange)="reserve($event)" (confirmed)="reserve($event)" />
```

## Exceptions and non-applicability

An auto-saving control may initiate a controlled save when a valid value changes, additionally handling duplicate prevention and failure. When existing `@Input` / `@Output` already satisfy the contract, there is no need to rewrite merely for syntax.

## Verification and coverage boundaries

Adjust continuously from 1 to 3: the parent should be 3 and the reservation count still 0. The parent changes the value to 2, and the control accordingly displays 2. Click confirm once: only one command with parameter 2 is received. Then independently verify parent duplicate prevention and the server result.
