# FE-API-008 · Validate the file response and release temporary download URLs

**执行摘要** 交付下载前核对响应，移除入口时回收对象 URL。

> v0.1.0 · 【强制】 · Reject error documents before creating a download link. Keep the URL alive while the user can use it and revoke it on replacement or disposal.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 javascript/html

**场景信号** 小型报表下载、二进制响应和浏览器内的临时 Blob 链接

## 正文规定

发布下载入口前，按接口核对状态码、响应类型、完整读体和必要的内容约束。对错误页、错误 JSON、未获授权或意外空文件，给出恢复入口。生成任务尚未完成时显示进度或任务号。拿到文件可提示“可下载”，禁止只因触发点击就显示“已保存到磁盘”。

用 `URL.createObjectURL` 暴露临时数据时，指定唯一持有者。链接仍可用或预览仍依赖该地址时保持地址有效，替换、关闭或卸载时撤下入口并撤销旧地址。不要靠猜测的延时回收。若允许多次请求，按 `FE-ASYNC-001` 拦住迟到结果。未经审核的内容不得直接作为同源活动文档预览。

## 验证方法

浏览器测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 文件流、错误页与告知用户的状态是否一致？
- 预览、下载共享同一地址时，是否确认最后一个消费者已释放？

**例外** 直链或大文件流可以不经过对象 URL。

**关联规则** [FE-API-001](./FE-API-001.md)、[FE-SEC-005](./FE-SEC-005.md)、[FE-PERF-003](./FE-PERF-003.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-API-008 原条款](../references/06-api-async.md#fe-api-008)，读到下一条规则前停止。
