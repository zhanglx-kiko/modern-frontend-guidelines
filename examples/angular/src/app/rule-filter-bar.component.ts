import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  viewChild
} from '@angular/core';
import type { AngularLevelFilter } from './rule-filter';

/**
 * 纯展示筛选栏子组件（FE-ANG-001 / FE-HTML-001）：
 * - 使用 signal input / output 保持单向数据流；
 * - 使用纯 computed 派生展示文案，零副作用；
 * - 暴露受控的 focusSearchInput() 供空态重置后安全恢复键盘焦点。
 */
@Component({
  selector: 'app-rule-filter-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="filter-bar" (submit)="$event.preventDefault()">
      <div class="field-group">
        <label for="ng-rule-search">按编号或关键字筛选</label>
        <input
          #searchInput
          id="ng-rule-search"
          type="search"
          [value]="query()"
          placeholder="例如 FE-ANG-001、Signal、DestroyRef..."
          (input)="onSearchInput($event)"
        />
      </div>

      <div class="level-group" role="group" aria-label="按约束等级筛选">
        @for (lv of levels; track lv) {
          <button
            type="button"
            class="pill"
            [class.active]="level() === lv"
            [attr.aria-pressed]="level() === lv"
            (click)="levelChange.emit(lv)"
          >
            {{ lv === 'ALL' ? '全部等级' : lv }}
          </button>
        }
        <button type="button" class="pill" (click)="resetFilters.emit()">重置筛选</button>
      </div>

      <p class="status-line" role="status" aria-live="polite" data-testid="ng-status">
        {{ summaryText() }}
      </p>
    </form>
  `
})
export class RuleFilterBarComponent {
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  readonly query = input.required<string>();
  readonly level = input.required<AngularLevelFilter>();
  readonly totalCount = input.required<number>();
  readonly visibleCount = input.required<number>();

  readonly queryChange = output<string>();
  readonly levelChange = output<AngularLevelFilter>();
  readonly resetFilters = output<void>();

  readonly levels: readonly AngularLevelFilter[] = ['ALL', '强制', '推荐', '参考'];

  readonly summaryText = computed(
    () => `当前显示 ${this.visibleCount()} 条规则（共 ${this.totalCount()} 条正式规则）`
  );

  onSearchInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.queryChange.emit(target.value);
    }
  }

  focusSearchInput(): void {
    this.searchInput()?.nativeElement.focus();
  }
}
