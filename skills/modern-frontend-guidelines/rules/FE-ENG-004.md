# FE-ENG-004 · Verify public configuration and source maps at delivery

**执行摘要** 从最终部署清单核对环境值和源码映射。

> v1.0.0 · 【强制】 · Build with explicit modes, parse public settings and inspect served files as well as source map references.

**适用** 宿主 node；阶段 authoring/build/test/delivery；语言 any

**场景信号** 多环境构建、同包推广与错误监控符号化

## 正文规定

记录执行命令、模式、变量来自构建还是运行环境及其消费者。解析布尔、数字与枚举，必需值缺失或非法时明确失败。切换服务器环境不会改写已经内联的客户端常量。同包跨环境部署时检查运行时公开配置的加载顺序、缓存和版本。

按分发策略分别列出页面、分块、静态资源和 Source Map。私有映射与实际构建标识对应，留在受控符号化通道，核对公开清单、旧缓存及直接访问结果。禁止以删掉引用注释作为保密依据；另核对映射的 `sourcesContent` 是否夹带未获准分发的源码原文。

## 验证方法

人工评审 · 仅人工评审

- 逐项核对公开清单与私有映射清单是否按分发策略分开
- 核对私有映射与实际构建标识的对应关系
- 核对旧缓存与直接访问私有映射的结果

**例外** 公开源码项目可以明确允许发布映射。

**关联规则** [FE-ENG-002](./FE-ENG-002.md)、[FE-SEC-002](./FE-SEC-002.md)、[FE-GATE-003](./FE-GATE-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ENG-004 原条款](../references/09-engineering-architecture.md#fe-eng-004)，读到下一条规则前停止。
