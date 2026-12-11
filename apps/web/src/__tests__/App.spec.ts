import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'

import App from '../App.vue'

const vacio = { template: '<div />' }

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', name: 'landing', component: vacio },
    { path: '/login', name: 'login', component: vacio },
    { path: '/dashboard', name: 'dashboard', component: vacio },
  ],
})

/**
 * Monta la raiz de la aplicacion con el router y el store reales, y reemplaza
 * los componentes de presentacion por dobles: la prueba verifica la decision
 * de App.vue, no el contenido de la barra ni de las notificaciones.
 */
async function montar(ruta: string) {
  await router.push(ruta)
  await router.isReady()

  return mount(App, {
    global: {
      plugins: [router, createPinia()],
      stubs: {
        AppNavbar: { template: '<nav data-test="navbar" />' },
        AppToast: vacio,
      },
    },
  })
}

describe('App', () => {
  it('oculta la barra de navegacion en una ruta publica', async () => {
    const wrapper = await montar('/login')

    expect(wrapper.find('[data-test="navbar"]').exists()).toBe(false)
  })

  it('muestra la barra de navegacion en una ruta privada', async () => {
    const wrapper = await montar('/dashboard')

    expect(wrapper.find('[data-test="navbar"]').exists()).toBe(true)
  })
})
