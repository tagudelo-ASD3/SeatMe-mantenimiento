/**
 * Cliente HTTP basado en la Fetch API del navegador.
 *
 * Reemplaza al cliente de axios (`api.ts`) durante la migración MIG-01 a MIG-04.
 * Devuelve directamente el cuerpo de la respuesta ya convertido desde JSON.
 */
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

/**
 * Error que se lanza cuando el servidor responde con un estado distinto de 2xx.
 *
 * Conserva la forma `response.status` y `response.data` que tenían los errores de axios,
 * para que las vistas que leen `e.response?.data?.error` sigan funcionando sin cambios.
 */
export class HttpError extends Error {
  readonly response: { status: number; data: unknown }

  constructor(status: number, data: unknown) {
    super(`La solicitud falló con estado ${status}`)
    this.name = 'HttpError'
    this.response = { status, data }
  }
}

/**
 * Convierte el texto de la respuesta en un objeto. Si no es JSON, devuelve el texto tal cual.
 */
function parseBody(text: string): unknown {
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/**
 * Envía una solicitud al servidor con el token de sesión, si existe.
 *
 * @param method - Método HTTP.
 * @param url - Ruta relativa a la URL base de la API.
 * @param body - Cuerpo opcional. Un `FormData` se envía tal cual; lo demás se envía como JSON.
 *
 * @returns El cuerpo de la respuesta.
 */
async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const token = localStorage.getItem('token')

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  const response = await fetch(`${BASE_URL}${url}`, { method, headers, body: payload })
  const data = parseBody(await response.text())

  if (!response.ok) {
    throw new HttpError(response.status, data)
  }

  return data as T
}

const http = {
  get: <T = any>(url: string) => request<T>('GET', url),
  post: <T = any>(url: string, body?: unknown) => request<T>('POST', url, body),
  patch: <T = any>(url: string, body?: unknown) => request<T>('PATCH', url, body),
  delete: <T = any>(url: string) => request<T>('DELETE', url),
}

export default http
