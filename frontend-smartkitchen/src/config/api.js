// Normaliza URLs eliminando barra final para evitar dobles // en endpoints.
const normalize = (url) => url?.replace(/\/$/, '')

const DEFAULT_API_URL = 'https://smartkitchen-production-f7b8.up.railway.app'
const envBaseUrl = normalize(import.meta.env.VITE_API_URL) || DEFAULT_API_URL

let preferredBaseUrl = envBaseUrl

// Lista de URLs candidatas. Se prioriza Railway y se permite override por VITE_API_URL.
export const API_BASE_URLS = [envBaseUrl]

// Ejecuta una petición contra la URL preferida y, si falla por red, prueba fallback.
export async function apiRequest(requestFactory) {
	const baseUrls = [preferredBaseUrl, ...API_BASE_URLS].filter((url, index, urls) => urls.indexOf(url) === index)

	let lastError

	for (const baseUrl of baseUrls) {
		try {
			const response = await requestFactory(baseUrl)
			preferredBaseUrl = baseUrl
			return response
		} catch (error) {
			if (error?.response) {
				throw error
			}
			lastError = error
		}
	}

	throw lastError
}
