import http from './http'

/**
 * Sube la imagen del avatar del usuario autenticado al servidor.
 *
 * Crea un FormData para enviar el archivo. El cliente `http` detecta el
 * FormData y deja que el navegador fije el encabezado `multipart/form-data`
 * junto con su boundary, por lo que aquí no se declara ningún encabezado.
 *
 * @param file - Archivo de imagen seleccionado por el usuario.
 *
 * @returns Datos del usuario devueltos por el servidor.
 */
export async function uploadAvatar(file: File) {
  const formData = new FormData()
  formData.append('avatar', file)

  return http.post('/users/avatar', formData)
}

/**
 * Obtiene el perfil del usuario autenticado.
 *
 * Realiza una solicitud GET al endpoint /users/me y devuelve
 * los datos del perfil recibidos del servidor.
 *
 * @returns Datos del perfil del usuario.
 */
export async function getProfile() {
  return http.get('/users/me')
}
