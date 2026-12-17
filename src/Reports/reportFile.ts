import type { AgentReportItem, AgentReportSection } from '../api/agentApi'

export function getReportSections(report: AgentReportItem): AgentReportSection[] {
  const sections: AgentReportSection[] = report.executiveSummary ? [{ paragraphs: [report.executiveSummary] }] : []
  if (report.sections?.length) return [...sections, ...report.sections]
  if (report.keyFindings?.length) sections.push({ heading: 'Key Findings', points: report.keyFindings })
  if (report.recommendations?.length) sections.push({ heading: 'Recommendations', points: report.recommendations })
  return sections
}

// The file holds only what the document itself says: no branding, labels or source lines are added
function buildReportHtml(report: AgentReportItem) {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const highlightsHtml = report.highlights?.length
    ? `<div class="kpis">${report.highlights
        .map((h) => `<div class="kpi"><div class="kpi-val">${esc(h.value)}</div><div class="kpi-lbl">${esc(h.label)}</div></div>`)
        .join('')}</div>`
    : ''
  const sectionsHtml = getReportSections(report)
    .map((sec) => {
      const listTag = sec.numbered ? 'ol' : 'ul'
      const heading = sec.heading ? `<h2>${esc(sec.heading)}</h2>` : ''
      const paragraphs = (sec.paragraphs ?? []).map((p) => `<p>${esc(p)}</p>`).join('')
      const points = sec.points?.length ? `<${listTag}>${sec.points.map((p) => `<li>${esc(p)}</li>`).join('')}</${listTag}>` : ''
      const table = sec.table
        ? `<table><thead><tr>${sec.table.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${sec.table.rows
            .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`)
            .join('')}</tbody></table>`
        : ''
      return heading + paragraphs + points + table
    })
    .join('')
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${esc(report.title)}</title>
<style>
  body { font-family: Arial, sans-serif; color: #0B1F4D; max-width: 860px; margin: 36px auto; padding: 0 28px; line-height: 1.6; }
  h1 { margin: 0 0 18px; font-size: 23px; }
  h2 { font-size: 15px; padding-bottom: 6px; margin-top: 22px; border-bottom: 2px solid #E2E8F0; break-after: avoid; }
  p { white-space: pre-line; }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 16px 0 20px; }
  .kpi { padding: 12px 14px; border: 1px solid #CBD5E1; border-top: 3px solid #0047FF; border-radius: 8px; background: #F8FAFC; }
  .kpi-val { font-size: 18px; font-weight: 800; color: #0B1F4D; }
  .kpi-lbl { font-size: 11px; color: #64748B; margin-top: 2px; }
  ul, ol { padding-left: 20px; }
  li { margin-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
  th, td { border: 1px solid #CBD5E1; padding: 7px 10px; text-align: left; vertical-align: top; }
  th { background: #F4F7FC; }
  tr { break-inside: avoid; }
  @media print { body { margin: 16px; } }
</style></head><body>
  <h1>${esc(report.title)}</h1>
  ${highlightsHtml}
  ${sectionsHtml}
</body></html>`
}

export function downloadReportFile(report: AgentReportItem) {
  const html = buildReportHtml(report)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${report.title.replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '_') || 'Document'}.html`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

export function printReportPdf(report: AgentReportItem) {
  const win = window.open('', '_blank', 'width=920,height=720')
  if (!win) return
  win.document.write(buildReportHtml(report))
  win.document.close()
  win.focus()
  setTimeout(() => win.print(), 250)
}
