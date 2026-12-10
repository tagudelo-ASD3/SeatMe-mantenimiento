import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import http, { HttpError } from '@/services/http'

function mockFetch(status: number, body: string) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(body || null, { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('cliente http (Fetch API)', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.unstubAllGlobals())

  it('devuelve el cuerpo en JSON y envía el token de sesión', async () => {
    localStorage.setItem('token', 'abc123')
    const fetchMock = mockFetch(200, JSON.stringify([{ id: '1', code: 'N-01' }]))

    const data = await http.get('/desks')

    expect(data).toEqual([{ id: '1', code: 'N-01' }])
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('http://localhost:3000/desks')
    expect(init.method).toBe('GET')
    expect(init.headers.Authorization).toBe('Bearer abc123')
  })

  it('no envía el encabezado Authorization si no hay sesión', async () => {
    const fetchMock = mockFetch(200, '[]')

    await http.get('/zones')

    expect(fetchMock.mock.calls[0]![1].headers.Authorization).toBeUndefined()
  })

  it('envía los objetos como JSON', async () => {
    const fetchMock = mockFetch(201, JSON.stringify({ id: 'r1' }))

    await http.post('/reservations', { deskId: 'd1', date: '2026-12-10' })

    const init = fetchMock.mock.calls[0]![1]
    expect(init.method).toBe('POST')
    expect(init.headers['Content-Type']).toBe('application/json')
    expect(init.body).toBe('{"deskId":"d1","date":"2026-12-10"}')
  })

  it('envía FormData sin fijar Content-Type para que el navegador ponga el boundary', async () => {
    const fetchMock = mockFetch(200, '{}')
    const form = new FormData()
    form.append('avatar', new Blob(['x']), 'foto.png')

    await http.post('/users/avatar', form)

    const init = fetchMock.mock.calls[0]![1]
    expect(init.body).toBe(form)
    expect(init.headers['Content-Type']).toBeUndefined()
  })

  it('lanza HttpError con el mismo formato de axios cuando el servidor responde con error', async () => {
    mockFetch(400, JSON.stringify({ error: 'El escritorio ya está reservado' }))

    const error = await http.patch('/reservations/r1/cancel').catch((e) => e)

    expect(error).toBeInstanceOf(HttpError)
    expect(error.response.status).toBe(400)
    expect(error.response?.data?.error).toBe('El escritorio ya está reservado')
  })

  it('devuelve null cuando la respuesta no tiene cuerpo', async () => {
    mockFetch(204, '')

    await expect(http.delete('/desks/d1')).resolves.toBeNull()
  })
})
