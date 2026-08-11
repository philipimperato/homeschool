<script setup lang="ts">
const { loggedIn, user, clear } = useUserSession()
const route = useRoute()

async function logout() {
  await clear()
  await navigateTo('/login')
}
</script>

<template>
  <UApp>
    <header
      v-if="loggedIn && !route.path.endsWith('/print')"
      class="border-b border-default bg-elevated/50 print:hidden"
    >
      <div class="max-w-5xl mx-auto flex items-center justify-between px-4 py-3">
        <NuxtLink to="/" class="font-semibold text-highlighted">
          Homeschool Reports
        </NuxtLink>
        <div class="flex items-center gap-3">
          <UAvatar :src="user?.avatarUrl ?? undefined" :alt="user?.name ?? user?.email" size="sm" />
          <span class="text-sm text-muted hidden sm:inline">{{ user?.name ?? user?.email }}</span>
          <UButton size="sm" color="neutral" variant="ghost" icon="i-lucide-log-out" @click="logout">
            Logout
          </UButton>
        </div>
      </div>
    </header>
    <NuxtPage />
  </UApp>
</template>
