<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

interface ReportRow {
  id: number
  childId: number
  childName: string
  schoolYear: string
  quarter: string
  submissionDate: string | null
  updatedAt: string
}
interface Child { id: number, name: string }

const toast = useToast()
const { data: reports, refresh: refreshReports } = await useFetch<ReportRow[]>('/api/reports')
const { data: childrenList, refresh: refreshChildren } = await useFetch<Child[]>('/api/children')

// --- new child ---
const childModalOpen = ref(false)
const newChildName = ref('')
async function addChild() {
  if (!newChildName.value.trim()) return
  await $fetch('/api/children', { method: 'POST', body: { name: newChildName.value } })
  newChildName.value = ''
  childModalOpen.value = false
  await refreshChildren()
  toast.add({ title: 'Child added' })
}

// --- new report ---
const reportModalOpen = ref(false)
const newReport = reactive({
  childId: undefined as number | undefined,
  schoolYear: '2025 – 2026',
  quarter: 'Q1'
})
const quarters = ['Q1', 'Q2', 'Q3', 'Q4']
const childOptions = computed(() =>
  (childrenList.value ?? []).map(c => ({ label: c.name, value: c.id }))
)
async function createReport() {
  if (!newReport.childId) return
  const report = await $fetch<{ id: number }>('/api/reports', { method: 'POST', body: { ...newReport } })
  reportModalOpen.value = false
  await navigateTo(`/reports/${report.id}`)
}

// --- clone ---
const cloneModalOpen = ref(false)
const cloneSource = ref<ReportRow | null>(null)
const cloneForm = reactive({ childId: undefined as number | undefined, schoolYear: '', quarter: 'Q1' })
function openClone(row: ReportRow) {
  cloneSource.value = row
  cloneForm.childId = row.childId
  cloneForm.schoolYear = row.schoolYear
  cloneForm.quarter = row.quarter
  cloneModalOpen.value = true
}
async function doClone() {
  if (!cloneSource.value) return
  const report = await $fetch<{ id: number }>(`/api/reports/${cloneSource.value.id}/clone`, {
    method: 'POST',
    body: { ...cloneForm }
  })
  cloneModalOpen.value = false
  toast.add({ title: 'Report cloned' })
  await refreshReports()
  await navigateTo(`/reports/${report.id}`)
}

// --- delete ---
const deleteTarget = ref<ReportRow | null>(null)
async function doDelete() {
  if (!deleteTarget.value) return
  await $fetch(`/api/reports/${deleteTarget.value.id}`, { method: 'DELETE' })
  deleteTarget.value = null
  toast.add({ title: 'Report deleted' })
  await refreshReports()
}
</script>

<template>
  <div class="max-w-5xl mx-auto px-4 py-8 space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-semibold text-highlighted">Quarterly Reports</h1>
      <div class="flex gap-2">
        <UButton color="neutral" variant="outline" icon="i-lucide-user-plus" @click="childModalOpen = true">
          Add Child
        </UButton>
        <UButton icon="i-lucide-plus" @click="reportModalOpen = true">
          New Report
        </UButton>
      </div>
    </div>

    <UCard v-if="!reports?.length">
      <p class="text-muted text-center py-8">No reports yet. Create one to get started.</p>
    </UCard>

    <UCard v-else>
      <table class="w-full text-sm">
        <thead>
          <tr class="text-left text-muted border-b border-default">
            <th class="py-2 pr-4 font-medium">Child</th>
            <th class="py-2 pr-4 font-medium">School Year</th>
            <th class="py-2 pr-4 font-medium">Quarter</th>
            <th class="py-2 pr-4 font-medium">Submitted</th>
            <th class="py-2 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in reports" :key="row.id" class="border-b border-default last:border-0">
            <td class="py-2.5 pr-4 text-highlighted font-medium">{{ row.childName }}</td>
            <td class="py-2.5 pr-4">{{ row.schoolYear }}</td>
            <td class="py-2.5 pr-4">{{ row.quarter }}</td>
            <td class="py-2.5 pr-4 text-muted">{{ row.submissionDate || '—' }}</td>
            <td class="py-2.5 text-right">
              <div class="flex justify-end gap-1">
                <UButton size="xs" variant="soft" icon="i-lucide-pencil" :to="`/reports/${row.id}`">Edit</UButton>
                <UButton size="xs" variant="soft" color="neutral" icon="i-lucide-copy" @click="openClone(row)">Clone</UButton>
                <UButton size="xs" variant="soft" icon="i-lucide-printer" color="neutral" :to="`/reports/${row.id}/print`">Print</UButton>
                <UButton size="xs" variant="soft" color="error" icon="i-lucide-trash-2" @click="deleteTarget = row" />
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </UCard>

    <!-- Add child modal -->
    <UModal v-model:open="childModalOpen" title="Add Child">
      <template #body>
        <form class="space-y-4" @submit.prevent="addChild">
          <UFormField label="Name">
            <UInput v-model="newChildName" placeholder="Child's full name" autofocus class="w-full" />
          </UFormField>
          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" @click="childModalOpen = false">Cancel</UButton>
            <UButton type="submit">Add</UButton>
          </div>
        </form>
      </template>
    </UModal>

    <!-- New report modal -->
    <UModal v-model:open="reportModalOpen" title="New Report">
      <template #body>
        <form class="space-y-4" @submit.prevent="createReport">
          <UFormField label="Child">
            <USelect v-model="newReport.childId" :items="childOptions" placeholder="Select child" class="w-full" />
          </UFormField>
          <UFormField label="School Year">
            <UInput v-model="newReport.schoolYear" class="w-full" />
          </UFormField>
          <UFormField label="Quarter">
            <USelect v-model="newReport.quarter" :items="quarters" class="w-full" />
          </UFormField>
          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" @click="reportModalOpen = false">Cancel</UButton>
            <UButton type="submit" :disabled="!newReport.childId">Create</UButton>
          </div>
        </form>
      </template>
    </UModal>

    <!-- Clone modal -->
    <UModal v-model:open="cloneModalOpen" title="Clone Report">
      <template #body>
        <form class="space-y-4" @submit.prevent="doClone">
          <p class="text-sm text-muted">
            Cloning {{ cloneSource?.childName }} — {{ cloneSource?.quarter }} {{ cloneSource?.schoolYear }}.
            All subjects and items are copied.
          </p>
          <UFormField label="Child">
            <USelect v-model="cloneForm.childId" :items="childOptions" class="w-full" />
          </UFormField>
          <UFormField label="School Year">
            <UInput v-model="cloneForm.schoolYear" class="w-full" />
          </UFormField>
          <UFormField label="Quarter">
            <USelect v-model="cloneForm.quarter" :items="quarters" class="w-full" />
          </UFormField>
          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" @click="cloneModalOpen = false">Cancel</UButton>
            <UButton type="submit">Clone</UButton>
          </div>
        </form>
      </template>
    </UModal>

    <!-- Delete confirm -->
    <UModal :open="!!deleteTarget" title="Delete Report" @update:open="v => { if (!v) deleteTarget = null }">
      <template #body>
        <div class="space-y-4">
          <p class="text-sm">
            Delete {{ deleteTarget?.childName }} — {{ deleteTarget?.quarter }} {{ deleteTarget?.schoolYear }}?
            This removes all its subjects and items.
          </p>
          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" @click="deleteTarget = null">Cancel</UButton>
            <UButton color="error" @click="doDelete">Delete</UButton>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
