import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

/**
 * Se reemplaza el cliente `http` por un doble de prueba y se conserva el resto
 * del módulo, de modo que `HttpError` siga siendo la clase real.
 */
type Peticion = (url: string, body?: unknown) => Promise<unknown>

vi.mock('@/services/http', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/http')>()),
  default: {
    get: vi.fn<Peticion>(),
    post: vi.fn<Peticion>(),
    patch: vi.fn<Peticion>(),
    delete: vi.fn<Peticion>(),
  },
}))

import http, { HttpError } from '@/services/http'
import { useAuthStore } from '@/stores/auth'

/** Construye un JWT de prueba con el payload indicado. */
function fakeToken(payload: Record<string, unknown>) {
  return `encabezado.${btoa(JSON.stringify(payload))}.firma`
}

describe('store de sesión migrado al cliente Fetch', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('lee el token del cuerpo plano que devuelve http.post, sin response.data', async () => {
    const token = fakeToken({ role: 'ADMIN', email: 'diego@seatme.co' })
    vi.mocked(http.post).mockResolvedValue({ token })

    const auth = useAuthStore()
    await auth.login('diego@seatme.co', 'secreta')

    expect(http.post).toHaveBeenCalledWith('/auth/login', {
      email: 'diego@seatme.co',
      password: 'secreta',
    })
    expect(auth.token).toBe(token)
    expect(auth.isAuthenticated).toBe(true)
    expect(auth.isAdmin).toBe(true)
    expect(localStorage.getItem('token')).toBe(token)
  })

  it('propaga el HttpError con la forma response.data.error que leen las vistas', async () => {
    vi.mocked(http.post).mockRejectedValue(new HttpError(401, { error: 'Credenciales inválidas' }))

    const auth = useAuthStore()
    const error = await auth.login('diego@seatme.co', 'incorrecta').catch((e) => e)

    expect(error).toBeInstanceOf(HttpError)
    expect(error.response?.data?.error).toBe('Credenciales inválidas')
    expect(auth.isAuthenticated).toBe(false)
    expect(localStorage.getItem('token')).toBeNull()
  })

  it('devuelve el cuerpo de la respuesta al registrar y limpia la sesión al salir', async () => {
    vi.mocked(http.post).mockResolvedValue({ id: 'u1', email: 'nuevo@seatme.co' })

    const auth = useAuthStore()
    const creado = await auth.register('nuevo@seatme.co', 'secreta', 'Nuevo', 'Usuario')

    expect(creado).toEqual({ id: 'u1', email: 'nuevo@seatme.co' })

    auth.logout()

    expect(auth.token).toBeNull()
    expect(auth.user).toBeNull()
    expect(localStorage.getItem('token')).toBeNull()
  })
})
