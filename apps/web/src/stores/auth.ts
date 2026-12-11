import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import http from '@/services/http'
import { getProfile } from '@/services/users'

/**
 * Decodifica el payload de un token JWT.
 *
 * Extrae la sección central del token y la convierte desde Base64
 * a un objeto JavaScript.
 *
 * @param token - Token JWT que se desea decodificar.
 *
 * @returns El payload decodificado del token o `null` si el token
 *          no tiene un formato válido.
 */
function decodeToken(token: string) {
  try {
    const payload = token.split('.')[1]
    return JSON.parse(atob(payload ?? ''))
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('token'))
  const user = ref<any>(decodeToken(token.value || ''))

  const isAuthenticated = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'ADMIN')
  const userRole = computed(() => user.value?.role || null)

  async function loadProfile() {
    try {
      const profile = await getProfile()
      user.value = { ...user.value, ...profile }
    } catch {
      // silencioso, si falla el usuario continua con los datos del JWT
    }
  }

  /**
   * Inicia la sesión del usuario y guarda el token devuelto por la API.
   *
   * El cliente `http` entrega el cuerpo de la respuesta ya convertido,
   * por lo que el token se lee directamente del resultado.
   *
   * @param email - Correo del usuario.
   * @param password - Contraseña del usuario.
   */
  async function login(email: string, password: string) {
    const session = await http.post<{ token: string }>('/auth/login', { email, password })

    token.value = session.token
    user.value = decodeToken(session.token)
    localStorage.setItem('token', session.token)
  }

  /**
   * Registra un nuevo usuario en el sistema.
   *
   * @param email - Correo del nuevo usuario.
   * @param password - Contraseña del nuevo usuario.
   * @param firstName - Nombre del nuevo usuario.
   * @param lastName - Apellido del nuevo usuario.
   *
   * @returns El cuerpo de la respuesta de la API.
   */
  async function register(email: string, password: string, firstName: string, lastName: string) {
    return http.post('/auth/register', { email, password, firstName, lastName })
  }

  function logout() {
    token.value = null
    user.value = null
    localStorage.removeItem('token')
  }

  return { token, user, isAuthenticated, isAdmin, userRole, login, register, logout, loadProfile }
})
