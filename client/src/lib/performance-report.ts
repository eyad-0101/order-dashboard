export type ExportPerformanceRow = {
  accountId: number;
  accountName: string;
  deliveries: number;
  orders: number;
  collected: number;
  remaining: number;
  collectionRate: number;
};

export type ExportPerformanceSection = {
  title: string;
  period: string;
  rows: ExportPerformanceRow[];
};

function csvCell(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

export function buildPerformanceReportCsv(sections: ExportPerformanceSection[]) {
  const lines = ["القسم,الفترة,السائق,عدد التوصيلات,إجمالي الطلبات,إجمالي المحصل,المتبقي,نسبة التحصيل"];
  for (const section of sections) {
    for (const row of section.rows) {
      lines.push([
        section.title,
        section.period,
        row.accountName,
        row.deliveries,
        row.orders.toFixed(2),
        row.collected.toFixed(2),
        row.remaining.toFixed(2),
        `${row.collectionRate.toFixed(1)}%`,
      ].map(csvCell).join(","));
    }
  }
  return `\uFEFF${lines.join("\n")}`;
}

function escapeXml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 0 }).format(value);
}

function renderSection(section: ExportPerformanceSection, offsetY: number) {
  const maxCollected = Math.max(...section.rows.map(row => row.collected), 1);
  const chartLeft = 270;
  const chartWidth = 740;
  const rowHeight = 46;
  const chartTop = offsetY + 65;
  const chartHeight = Math.max(section.rows.length, 1) * rowHeight;
  const rows = section.rows.length ? section.rows : [{ accountId: 0, accountName: "لا توجد بيانات", deliveries: 0, orders: 0, collected: 0, remaining: 0, collectionRate: 0 }];

  return `<g>
    <text x="1150" y="${offsetY + 30}" text-anchor="end" class="section-title">${escapeXml(section.title)}</text>
    <text x="1150" y="${offsetY + 52}" text-anchor="end" class="period">${escapeXml(section.period)}</text>
    <line x1="80" y1="${offsetY + 75}" x2="1150" y2="${offsetY + 75}" class="divider" />
    ${rows.map((row, index) => {
      const y = chartTop + index * rowHeight;
      const barWidth = Math.round((row.collected / maxCollected) * chartWidth);
      return `<g>
        <text x="250" y="${y + 23}" text-anchor="end" class="label">${escapeXml(row.accountName)}</text>
        <rect x="270" y="${y + 5}" width="${Math.max(barWidth, row.collected > 0 ? 4 : 0)}" height="24" rx="12" class="bar" />
        <text x="${Math.min(270 + barWidth + 16, 1080)}" y="${y + 23}" class="value">${formatNumber(row.collected)} محصل · ${formatNumber(row.deliveries)} توصيل</text>
      </g>`;
    }).join("")}
  </g>`;
}

export function buildPerformanceReportSvg(sections: ExportPerformanceSection[]) {
  const sectionHeights = sections.map(section => 115 + Math.max(section.rows.length, 1) * 46);
  const height = 80 + sectionHeights.reduce((total, value) => total + value, 0);
  let offsetY = 35;
  const body = sections.map((section, index) => {
    const content = renderSection(section, offsetY);
    offsetY += sectionHeights[index] ?? 0;
    return content;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${height}" viewBox="0 0 1200 ${height}" direction="rtl">
    <style>
      text { font-family: Arial, "Noto Sans Arabic", sans-serif; }
      .title { font-size: 28px; font-weight: 700; fill: #123c3a; }
      .subtitle { font-size: 15px; fill: #64748b; }
      .section-title { font-size: 21px; font-weight: 700; fill: #123c3a; }
      .period { font-size: 14px; fill: #64748b; }
      .label { font-size: 15px; font-weight: 700; fill: #243b53; }
      .value { font-size: 13px; fill: #52606d; }
      .bar { fill: #c99b43; }
      .divider { stroke: #d9e2ec; stroke-width: 1; }
    </style>
    <rect width="1200" height="${height}" fill="#f7faf9" />
    <text x="1150" y="45" text-anchor="end" class="title">تقرير أداء التوصيلات</text>
    <text x="1150" y="68" text-anchor="end" class="subtitle">عدد التوصيلات وإجمالي التحصيل حسب السائق</text>
    ${body}
  </svg>`;
}

export function downloadTextFile(content: string, filename: string, type: string) {
  const href = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(href);
}
