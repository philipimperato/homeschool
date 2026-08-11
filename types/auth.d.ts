declare module '#auth-utils' {
  interface User {
    id: number
    email: string
    name: string | null
    avatarUrl: string | null
  }
}

export {}
