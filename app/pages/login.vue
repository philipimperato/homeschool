<script setup lang="ts">
const { loggedIn } = useUserSession()
const route = useRoute()

watchEffect(() => {
  if (loggedIn.value) navigateTo('/')
})
</script>

<template>
  <div class="min-h-screen flex items-center justify-center">
    <UCard class="w-full max-w-sm">
      <div class="text-center space-y-4 py-4">
        <h1 class="text-xl font-semibold text-highlighted">Homeschool Reports</h1>
        <p class="text-sm text-muted">Sign in to manage quarterly reports.</p>
        <UAlert
          v-if="route.query.error"
          color="error"
          variant="subtle"
          title="Sign-in failed. Please try again."
        />
        <UButton to="/auth/google" external icon="i-simple-icons-google" size="lg" block>
          Sign in with Google
        </UButton>
      </div>
    </UCard>
  </div>
</template>
