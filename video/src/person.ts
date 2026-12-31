import raw from './data.json'

export const title = 'LinkedIn Wrap-Up 2026'

// Jane Doe es ficticia: el retrato es un dibujo y las cifras son inventadas
export const person = {
  first: 'Jane',
  name: 'Jane Doe',
  headline: 'Diseñadora de producto',
  headlineLines: ['Diseñadora de producto'],
  photo: 'portrait.jpg',
  // Centro de la cara y ancho del recorte, en fracción de la foto
  focus: { x: 0.5, y: 0.5, size: 1 },
  year: 2026,
  days: raw.days,
  impressions: 823323,
  reached: 231904,
  gained: raw.followers,
  followers: { total: 9482, gained: 4578 },
  week: [
    ['Lunes', 2080], ['Martes', 2647], ['Miércoles', 2411], ['Jueves', 2805], ['Viernes', 2446], ['Sábado', 1603], ['Domingo', 1889],
  ] as [string, number][],
  places: [
    ['Nueva York', 14], ['Londres', 9], ['Toronto', 6], ['San Francisco', 5], ['Ciudad de México', 4], ['Madrid', 4], ['Berlín', 3], ['São Paulo', 3],
  ] as [string, number][],
  record: { index: 329, label: '26 de noviembre', impressions: 47964, followers: 225, engagements: 983 },
  posts: [
    ['Renuncié sin tener otro trabajo', 91482],
    ['Tres preguntas que hago en cada entrevista', 63205],
    ['Lo que aprendí liderando mi primer equipo', 41876],
    ['Dejé de hacer reuniones los lunes', 30194],
    ['Mi primer cliente llegó por un comentario', 24730],
  ] as [string, number][],
}

export const n = (v: number) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
