<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

interface Item { id: number, subjectId: number, title: string, detail: string | null, sortOrder: number }
interface Subject { id: number, reportId: number, name: string, provider: string | null, grade: string | null, sortOrder: number, items: Item[] }
interface FullReport {
  id: number
  childId: number
  schoolYear: string
  quarter: string
  submissionDate: string | null
  parentGuardian: string | null
  address: string | null
  schoolDistrict: string | null
  totalHours: string | null
  child: { id: number, name: string }
  subjects: Subject[]
}

const route = useRoute()
const toast = useToast()
const reportId = Number(route.params.id)

const { data: report, refresh } = await useFetch<FullReport>(`/api/reports/${reportId}`)

// --- report meta ---
const meta = reactive({
  schoolYear: '', quarter: '', submissionDate: '', parentGuardian: '',
  address: '', schoolDistrict: '', totalHours: ''
})
watchEffect(() => {
  if (!report.value) return
  meta.schoolYear = report.value.schoolYear
  meta.quarter = report.value.quarter
  meta.submissionDate = report.value.submissionDate ?? ''
  meta.parentGuardian = report.value.parentGuardian ?? ''
  meta.address = report.value.address ?? ''
  meta.schoolDistrict = report.value.schoolDistrict ?? ''
  meta.totalHours = report.value.totalHours ?? ''
})
async function saveMeta() {
  await $fetch(`/api/reports/${reportId}`, { method: 'PATCH', body: { ...meta } })
  toast.add({ title: 'Report saved' })
  await refresh()
}

// --- subjects ---
const newSubject = reactive({ name: '', provider: '', grade: '' })
async function addSubject(items?: Array<{ title: string, detail: string | null }>) {
  if (!newSubject.name.trim()) return
  const maxOrder = Math.max(0, ...(report.value?.subjects.map(s => s.sortOrder) ?? []))
  const subject = await $fetch<{ id: number }>('/api/subjects', {
    method: 'POST',
    body: { reportId, ...newSubject, sortOrder: maxOrder + 1 }
  })
  if (items?.length) {
    for (const [idx, item] of items.entries()) {
      await $fetch('/api/items', {
        method: 'POST',
        body: { subjectId: subject.id, title: item.title, detail: item.detail, sortOrder: idx }
      })
    }
  }
  Object.assign(newSubject, { name: '', provider: '', grade: '' })
  await refresh()
}

// --- AI ---
const suggesting = ref(false)
async function suggestSubject() {
  if (!newSubject.name.trim() || suggesting.value) return
  suggesting.value = true
  try {
    const { items } = await $fetch<{ items: Array<{ title: string, detail: string | null }> }>(
      '/api/ai/suggest-subject',
      { method: 'POST', body: { reportId, subjectName: newSubject.name, provider: newSubject.provider } }
    )
    await addSubject(items)
    toast.add({ title: 'Subject added with AI suggestions', description: 'Review and edit the items — AI output is a draft.' })
  } catch (e: any) {
    toast.add({ title: 'AI suggestion failed', description: e?.data?.statusMessage ?? 'Please try again.', color: 'error' })
  } finally {
    suggesting.value = false
  }
}

const filling = ref(false)
const fillConfirmOpen = ref(false)
async function fillReport() {
  fillConfirmOpen.value = false
  filling.value = true
  try {
    const { applied } = await $fetch<{ applied: number }>('/api/ai/fill-report', {
      method: 'POST',
      body: { reportId }
    })
    await refresh()
    toast.add({ title: `Updated ${applied} items for ${report.value?.quarter}`, description: 'Review the details — AI output is a draft.' })
  } catch (e: any) {
    toast.add({ title: 'AI fill failed', description: e?.data?.statusMessage ?? 'Please try again.', color: 'error' })
  } finally {
    filling.value = false
  }
}
async function saveSubject(s: Subject) {
  await $fetch(`/api/subjects/${s.id}`, {
    method: 'PATCH',
    body: { name: s.name, provider: s.provider, grade: s.grade }
  })
  toast.add({ title: `${s.name} saved` })
}
async function deleteSubject(s: Subject) {
  await $fetch(`/api/subjects/${s.id}`, { method: 'DELETE' })
  await refresh()
}

// --- items ---
const newItems = reactive<Record<number, { title: string, detail: string }>>({})
function draft(subjectId: number) {
  if (!newItems[subjectId]) newItems[subjectId] = { title: '', detail: '' }
  return newItems[subjectId]
}
async function addItem(s: Subject) {
  const d = draft(s.id)
  if (!d.title.trim()) return
  const maxOrder = Math.max(0, ...s.items.map(i => i.sortOrder))
  await $fetch('/api/items', {
    method: 'POST',
    body: { subjectId: s.id, title: d.title, detail: d.detail || null, sortOrder: maxOrder + 1 }
  })
  d.title = ''
  d.detail = ''
  await refresh()
}
async function saveItem(i: Item) {
  await $fetch(`/api/items/${i.id}`, { method: 'PATCH', body: { title: i.title, detail: i.detail } })
}
async function deleteItem(i: Item) {
  await $fetch(`/api/items/${i.id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <div v-if="report" class="max-w-5xl mx-auto px-4 py-8 space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <UButton variant="link" color="neutral" icon="i-lucide-arrow-left" to="/" class="pl-0">Back</UButton>
        <h1 class="text-2xl font-semibold text-highlighted">
          {{ report.child.name }} — {{ report.quarter }} {{ report.schoolYear }}
        </h1>
      </div>
      <div class="flex gap-2">
        <UButton
          icon="i-lucide-sparkles"
          color="primary"
          variant="soft"
          :loading="filling"
          @click="fillConfirmOpen = true"
        >
          Fill {{ report.quarter }} items with AI
        </UButton>
        <UButton icon="i-lucide-printer" color="neutral" variant="outline" :to="`/reports/${report.id}/print`">
          Print / PDF
        </UButton>
      </div>
    </div>

    <!-- Meta -->
    <UCard>
      <template #header>
        <span class="font-medium">Report Details</span>
      </template>
      <form class="grid grid-cols-1 sm:grid-cols-2 gap-4" @submit.prevent="saveMeta">
        <UFormField label="School Year"><UInput v-model="meta.schoolYear" class="w-full" /></UFormField>
        <UFormField label="Quarter">
          <USelect v-model="meta.quarter" :items="['Q1', 'Q2', 'Q3', 'Q4']" class="w-full" />
        </UFormField>
        <UFormField label="Date of Submission"><UInput v-model="meta.submissionDate" placeholder="06/29/2026" class="w-full" /></UFormField>
        <UFormField label="Parent / Guardian"><UInput v-model="meta.parentGuardian" class="w-full" /></UFormField>
        <UFormField label="Address"><UInput v-model="meta.address" class="w-full" /></UFormField>
        <UFormField label="School District"><UInput v-model="meta.schoolDistrict" class="w-full" /></UFormField>
        <UFormField label="Total Hours of Instruction"><UInput v-model="meta.totalHours" placeholder="225+" class="w-full" /></UFormField>
        <div class="flex items-end justify-end">
          <UButton type="submit">Save Details</UButton>
        </div>
      </form>
    </UCard>

    <!-- Subjects -->
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold text-highlighted">Course of Study</h2>
    </div>

    <UCard v-for="s in report.subjects" :key="s.id">
      <template #header>
        <div class="flex items-end gap-3 flex-wrap">
          <UFormField label="Subject" class="grow min-w-40">
            <UInput v-model="s.name" class="w-full" />
          </UFormField>
          <UFormField label="Curriculum / Provider" class="grow min-w-40">
            <UInput v-model="s.provider" placeholder="Abeka" class="w-full" />
          </UFormField>
          <UFormField label="Grade" class="w-24">
            <UInput v-model="s.grade" placeholder="A+" class="w-full" />
          </UFormField>
          <div class="flex gap-1 pb-0.5">
            <UButton size="sm" variant="soft" icon="i-lucide-save" @click="saveSubject(s)" />
            <UButton size="sm" variant="soft" color="error" icon="i-lucide-trash-2" @click="deleteSubject(s)" />
          </div>
        </div>
      </template>

      <div class="space-y-2">
        <div v-for="i in s.items" :key="i.id" class="flex items-center gap-2">
          <UInput v-model="i.title" class="grow" @blur="saveItem(i)" />
          <UInput v-model="i.detail" placeholder="p. 135 – Completion of textbook" class="w-72" @blur="saveItem(i)" />
          <UButton size="xs" variant="ghost" color="error" icon="i-lucide-x" @click="deleteItem(i)" />
        </div>
        <form class="flex items-center gap-2 pt-1" @submit.prevent="addItem(s)">
          <UInput v-model="draft(s.id).title" placeholder="New book / activity…" class="grow" />
          <UInput v-model="draft(s.id).detail" placeholder="Progress note (optional)" class="w-72" />
          <UButton type="submit" size="xs" variant="soft" icon="i-lucide-plus">Add</UButton>
        </form>
      </div>
    </UCard>

    <!-- Add subject -->
    <UCard>
      <template #header><span class="font-medium">Add Subject</span></template>
      <form class="flex items-end gap-3 flex-wrap" @submit.prevent="addSubject">
        <UFormField label="Subject" class="grow min-w-40">
          <UInput v-model="newSubject.name" placeholder="Reading" class="w-full" />
        </UFormField>
        <UFormField label="Curriculum / Provider" class="grow min-w-40">
          <UInput v-model="newSubject.provider" placeholder="Abeka Readers" class="w-full" />
        </UFormField>
        <UFormField label="Grade" class="w-24">
          <UInput v-model="newSubject.grade" placeholder="A+" class="w-full" />
        </UFormField>
        <UButton type="submit" icon="i-lucide-plus" class="mb-0.5">Add Subject</UButton>
        <UButton
          type="button"
          icon="i-lucide-sparkles"
          variant="soft"
          class="mb-0.5"
          :loading="suggesting"
          :disabled="!newSubject.name.trim()"
          @click="suggestSubject"
        >
          Add with AI items
        </UButton>
      </form>
      <p class="text-xs text-muted mt-2">
        "Add with AI items" looks up the curriculum online and drafts {{ report.quarter }} line items — always review before submitting.
      </p>
    </UCard>

    <!-- Fill report confirm -->
    <UModal v-model:open="fillConfirmOpen" title="Fill items with AI">
      <template #body>
        <div class="space-y-4">
          <p class="text-sm">
            AI will look up each curriculum and rewrite every item's progress note to fit
            <strong>{{ report.quarter }} {{ report.schoolYear }}</strong> (e.g. page ranges scaled to the quarter).
            Existing details will be overwritten. This can take up to a minute.
          </p>
          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" @click="fillConfirmOpen = false">Cancel</UButton>
            <UButton icon="i-lucide-sparkles" @click="fillReport">Fill items</UButton>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
