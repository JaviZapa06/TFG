const API_URL = "http://192.168.1.130:8080";

export async function api(ruta, {metodo = 'GET', datos, token} = {}) {
    const cabeceras = {};
    if (datos) cabeceras["Content-Type"] = 'application/json';
    if (token) cabeceras.Authorization = `Bearer ${token}`;

    let respuesta;
    try {
        respuesta = await fetch(API_URL + ruta, {
            method: metodo,
            headers: cabeceras,
            body: datos ? JSON.stringify(datos) : undefined,
        });
    } catch {
        throw new Error("No se puede conectar con el servidor");
    }

    const texto = await respuesta.text();
    const json = texto ? JSON.parse(texto) : null;
    if (!respuesta.ok) throw new Error(json?.detail ?? "Algo ha fallado");
    return json;
}