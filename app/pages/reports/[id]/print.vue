<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

interface Item { id: number, title: string, detail: string | null }
interface Subject { id: number, name: string, provider: string | null, grade: string | null, items: Item[] }
interface FullReport {
  id: number
  schoolYear: string
  quarter: string
  submissionDate: string | null
  parentGuardian: string | null
  address: string | null
  schoolDistrict: string | null
  totalHours: string | null
  child: { name: string }
  subjects: Subject[]
}

const route = useRoute()
const { data: report } = await useFetch<FullReport>(`/api/reports/${route.params.id}`)

function printPage() {
  window.print()
}
</script>

<template>
  <div v-if="report" class="report-root">
    <div class="toolbar no-print">
      <div>📝 {{ report.child.name }} — {{ report.quarter }} Report &nbsp;|&nbsp; Ready to print or save as PDF. Enable "Background graphics".</div>
      <div class="toolbar-actions">
        <button @click="navigateTo(`/reports/${report.id}`)">Back to Edit</button>
        <button @click="printPage">Print / Save as PDF</button>
      </div>
    </div>

    <div class="page">
      <h1 class="doc-title">Quarterly Home Instruction Report</h1>
      <div class="heading-meta">
        <div class="name">{{ report.child.name }} &mdash; {{ report.quarter }}</div>
        <div v-if="report.address" class="address">{{ report.address }}</div>
        <div v-if="report.submissionDate" class="submitted">Date of Submission: {{ report.submissionDate }}</div>
      </div>

      <hr class="divider">

      <table class="meta-table">
        <tbody>
          <tr><td class="label">School Year</td><td>{{ report.schoolYear }}</td></tr>
          <tr><td class="label">Reporting Period</td><td>{{ report.quarter }}</td></tr>
          <tr v-if="report.parentGuardian"><td class="label">Parent / Guardian</td><td>{{ report.parentGuardian }}</td></tr>
          <tr v-if="report.totalHours"><td class="label">Total Hours of Instruction</td><td>{{ report.totalHours }}</td></tr>
          <tr v-if="report.schoolDistrict"><td class="label">School District</td><td>{{ report.schoolDistrict }}</td></tr>
        </tbody>
      </table>

      <h2>Course of Study</h2>

      <div v-for="s in report.subjects" :key="s.id" class="subject">
        <table class="subject-head">
          <tbody>
            <tr>
              <td class="subj-info">
                <div class="subj-name">{{ s.name }}</div>
                <div v-if="s.provider" class="subj-company">{{ s.provider }}</div>
              </td>
              <td class="subj-grade"><span v-if="s.grade" class="grade-display">{{ s.grade }}</span></td>
            </tr>
          </tbody>
        </table>
        <table class="books-table">
          <tbody>
            <tr v-for="i in s.items" :key="i.id">
              <td class="book-title">{{ i.title }}</td>
              <td class="book-pages">{{ i.detail }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.report-root {
  --primary: #1F4E79;
  --accent:  #2E75B6;
  --light:   #E7EFF7;
  --muted:   #666;
  --rpt-text: #222;
  --rule:    #D5DCE4;

  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
               "Helvetica Neue", Arial, sans-serif;
  color: var(--rpt-text);
  font-size: 11pt;
  line-height: 1.45;
  background: #f5f5f5;
  min-height: 100vh;
}

.page {
  max-width: 8.5in;
  margin: 0 auto;
  padding: 0.75in;
  background: #fff;
  box-shadow: 0 0 8px rgba(0,0,0,.08);
}

@page { size: letter; margin: 0.6in 0.75in; }

.doc-title {
  color: var(--primary);
  text-align: center;
  font-size: 22pt;
  font-weight: 700;
  margin: 0 0 0.5em;
  letter-spacing: 0.01em;
}
.heading-meta { text-align: center; margin: 0; }
.heading-meta .name { font-size: 14pt; font-weight: 600; margin-bottom: 0.2em; }
.heading-meta .address,
.heading-meta .submitted { font-size: 11pt; color: var(--muted); margin: 0.15em 0; }

hr.divider { border: 0; border-top: 2px solid var(--accent); margin: 1.5em 0; }

h2 {
  color: var(--primary);
  font-size: 13pt;
  font-weight: 700;
  margin: 1.6em 0 0.6em;
  padding-bottom: 0.25em;
  border-bottom: 1px solid var(--rule);
}

.meta-table { width: 100%; border-collapse: collapse; margin-bottom: 0.4em; font-size: 9pt; }
.meta-table td { border: 0; padding: 2px 10px 2px 0; vertical-align: middle; text-align: right; }
.meta-table td.label {
  text-align: left;
  width: 32%;
  white-space: nowrap;
  font-weight: 600;
  color: var(--muted);
  font-size: 9pt;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.subject { page-break-inside: avoid; break-inside: avoid; margin-bottom: 1.3em; }
.subject-head {
  width: 100%;
  border-collapse: collapse;
  border-bottom: 2px solid var(--primary);
  margin-bottom: 6px;
}
.subject-head td { border: 0; padding: 0 0 4px; vertical-align: bottom; }
.subject-head .subj-info { width: 82%; }
.subject-head .subj-name {
  color: var(--primary);
  font-size: 13pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.subject-head .subj-company { color: var(--muted); font-size: 10.5pt; font-style: italic; margin-top: 2px; }
.subject-head .subj-grade { width: 18%; text-align: right; vertical-align: top; }
.grade-display {
  color: var(--primary);
  font-size: 13pt;
  font-weight: 700;
  text-align: center;
  line-height: 1;
  padding: 4px 10px;
  display: inline-block;
}

.books-table { width: 100%; border-collapse: collapse; }
.books-table td { border: 0; padding: 3px 0; vertical-align: baseline; font-size: 11pt; }
.books-table .book-title { width: 60%; }
.books-table .book-pages { width: 40%; text-align: right; color: var(--muted); }

.toolbar {
  position: sticky; top: 0;
  background: var(--primary); color: #fff;
  padding: 10px 16px;
  z-index: 100;
  display: flex; align-items: center; justify-content: space-between;
  font-size: 10pt;
  box-shadow: 0 2px 4px rgba(0,0,0,.15);
  gap: 12px;
  flex-wrap: wrap;
}
.toolbar-actions { display: flex; gap: 8px; }
.toolbar button {
  background: #fff; color: var(--primary);
  border: 0; padding: 7px 16px;
  border-radius: 3px;
  font-weight: 600; cursor: pointer;
  font-size: 10pt;
}
.toolbar button:hover { background: var(--light); }

@media print {
  .report-root { background: #fff; }
  .page { margin: 0; padding: 0; max-width: none; box-shadow: none; }
  .toolbar, .no-print { display: none !important; }
  .report-root :deep(*) {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  h2, .subject { page-break-after: avoid; }
  .subject { page-break-inside: avoid; }
}
</style>
