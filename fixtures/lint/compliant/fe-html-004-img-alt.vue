<script setup lang="ts">
// FE-HTML-004 合规：信息图写等价 alt，装饰图 alt=""，动态图绑 :alt。
declare const chartAlt: string;
</script>

<template>
  <div>
    <img src="chart.png" alt="月度订单趋势图" />
    <img src="divider.png" alt="" />
    <img src="dynamic.png" :alt="chartAlt" />
  </div>
</template>
