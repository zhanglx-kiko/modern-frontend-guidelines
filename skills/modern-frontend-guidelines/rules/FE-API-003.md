# FE-API-003 · Keep filters, ordering and continuation tokens in the same query

**执行摘要** 让筛选、排序与翻页共用同一查询条件。

> v1.0.0 · 【强制】 · Carry a cursor only within its query. Reset pagination when the query changes and use the API’s end signal even for short or empty pages.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 typescript/javascript

**场景信号** 按时间筛选的订单列表和支持游标续查的搜索结果

## 正文规定

把筛选、排序字段及方向、可见数据范围和分页位置组成一次查询。改变条件或清空筛选时，先将页号归到约定起点或取消游标，再发新请求。旧数据、总数和选择范围按新条件一起核对，迟到响应按 `FE-ASYNC-001` 处理。

- 页号接口要约定从 0 还是 1 开始。若删除使末页越界，按新总数请求合法页，避免无限回退。总数缺失或只是估计值时，不显示虚构的精确页数。
- 游标接口按原值传回服务端发出的令牌，禁止拆解拼装。按契约判断末页。令牌过期时保留条件，提示从头刷新，不能把新首页接在旧结果之后。同一查询内连续出现重复令牌应停止自动加载并报告异常；已见令牌集合属于这一次查询，换条件就换新集合，不得用模块级全局集合跨查询判重——新查询合法返回相同令牌字符串会被误报，续查失败后用同一令牌重试也会被自己拦下。
- 数据可变时与服务端约定稳定的次序，例如 `createdAt DESC, id DESC`。要求全量不重不漏的导出另约快照边界，唯一排序本身无法冻结期间的增删。

## 验证方法

人工评审 · 仅人工评审

- 切换条件后的第一个请求是否仍携带旧游标？
- 空页有下一页标记时，用户能否继续？

**例外** 页号、偏移量和续查令牌不互相换算。

**关联规则** [FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-UX-005](./FE-UX-005.md)、[FE-API-001](./FE-API-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-API-003 原条款](../references/06-api-async.md#fe-api-003)，读到下一条规则前停止。
