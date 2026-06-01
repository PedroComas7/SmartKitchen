// Normaliza URLs eliminando barra final para evitar dobles // en endpoints.
const normalize = (url) => url?.replace(/\/$/, '')

const envBaseUrl = normalize(import.meta.env.VITE_API_URL)
const browserHost = typeof window !== 'undefined' ? window.location.hostname : null

const buildHostCandidates = () => {
	const hosts = [browserHost, '127.0.0.1', 'localhost'].filter(Boolean)
	return [...new Set(hosts)]
}

const buildDefaultBaseUrls = () => {
	const hosts = buildHostCandidates()
	return hosts.flatMap((host) => [`http://${host}:8080`, `http://${host}:8000`])
}

let preferredBaseUrl = envBaseUrl || null

// Lista de URLs candidatas. Siempre probamos primero la ruta relativa para aprovechar el proxy de Vite.
export const API_BASE_URLS = [
	'',
	...(envBaseUrl ? [envBaseUrl] : []),
	...buildDefaultBaseUrls(),
].filter((url, index, urls) => urls.indexOf(url) === index)

// Ejecuta una petición contra la URL preferida y, si falla por red, prueba fallback.
export async function apiRequest(requestFactory) {
	const baseUrls = [
		'',
		...(preferredBaseUrl ? [preferredBaseUrl] : []),
		...API_BASE_URLS,
	].filter((url, index, urls) => urls.indexOf(url) === index)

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
