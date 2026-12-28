// Cliente de la API. El panel corre en el navegador y siempre usa "/api":
// en producción Nginx lo manda al backend y en desarrollo lo hace `next dev` (ver next.config.ts).

const TOKEN_KEY = "gema_token";

export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

function buildUrl(path: string, query?: Query) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
  }
  const qs = params.toString();
  return `/api${path}${qs ? `?${qs}` : ""}`;
}

async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(buildUrl(path, query), {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && path !== "/auth/login") {
    // Sesión vencida o usuario desactivado: vuelve al login.
    tokenStore.clear();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    }
  }

  if (!res.ok) {
    let message = `Error ${res.status}`;
    try {
      const data = await res.json();
      // Nest devuelve message como string o como lista (errores de validación).
      message = Array.isArray(data.message) ? data.message.join(". ") : data.message ?? message;
    } catch {}
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/** Sube un archivo (multipart, campo "file"). */
async function upload<T>(path: string, file: File): Promise<T> {
  const form = new FormData();
  form.append("file", file);
  const token = tokenStore.get();
  const res = await fetch(buildUrl(path), {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (!res.ok) {
    let message = `Error ${res.status}`;
    try {
      message = (await res.json()).message ?? message;
    } catch {}
    throw new ApiError(res.status, message);
  }
  return res.json() as Promise<T>;
}

/** Sube un archivo directo al almacenamiento (R2) con un link firmado, informando el avance de 0 a 1. */
function putFile(url: string, file: File, mimeType: string, onProgress: (fraction: number) => void): Promise<void> {
  const failed = "Se cortó la subida: revisá la conexión y probá de nuevo";
  return new Promise((resolve, reject) => {
    // XMLHttpRequest y no fetch: fetch no informa el avance de la subida.
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", mimeType);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new ApiError(xhr.status, failed)));
    xhr.onerror = () => reject(new ApiError(0, failed));
    xhr.send(file);
  });
}

/** Descarga un archivo protegido y devuelve una URL local (blob:) para <img> o para abrir. */
async function blobUrl(path: string): Promise<string> {
  const token = tokenStore.get();
  const res = await fetch(buildUrl(path), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new ApiError(res.status, "No se pudo cargar el archivo");
  return URL.createObjectURL(await res.blob());
}

/** Descarga un archivo protegido (las planillas) con el nombre que indica el backend. */
async function download(path: string, query?: Query): Promise<void> {
  const token = tokenStore.get();
  const res = await fetch(buildUrl(path, query), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) {
    let message = "No se pudo descargar el archivo";
    try {
      const data = await res.json();
      message = Array.isArray(data.message) ? data.message.join(". ") : data.message ?? message;
    } catch {}
    throw new ApiError(res.status, message);
  }
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "reporte.xlsx";
  link.click();
  // Un rato después: revocarla enseguida puede cortar la descarga en algunos navegadores.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const PRINT_FRAME_ID = "gema-print";

/** Abre la ventana de impresión del navegador con un PDF protegido, sin descargarlo. */
async function printPdf(path: string): Promise<void> {
  const url = await blobUrl(path);

  // Se limpia recién en la impresión siguiente: sacarlo antes puede cortar la que está en curso.
  const previous = document.getElementById(PRINT_FRAME_ID) as HTMLIFrameElement | null;
  if (previous) {
    URL.revokeObjectURL(previous.src);
    previous.remove();
  }

  const frame = document.createElement("iframe");
  frame.id = PRINT_FRAME_ID;
  // Sin tamaño en vez de display:none, porque algunos navegadores no imprimen un iframe oculto.
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
  };
  frame.src = url;
  document.body.appendChild(frame);
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>("GET", path, undefined, query),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  del: <T = void>(path: string) => request<T>("DELETE", path),
  upload,
  putFile,
  blobUrl,
  download,
  printPdf,
};

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Ocurrió un error");
