type LessonFilm = {
  title: string
  src: string
  poster: string
  caption: string
  description: string
  captions?: string
}

const lessonFilms: Record<string, LessonFilm> = {
  'cn.network-layers': {
    title: 'One photo, seven jobs.',
    src: '/lesson-media/network-layers/osi-storyboard-preview.mp4',
    poster: '/lesson-media/network-layers/osi-storyboard-poster.png',
    caption: 'Silent storyboard preview · 0:16',
    description: 'A photo travels from your phone through the home router and a service, then reaches a friend’s phone.',
  },
}

export function findLessonFilm(id: string): LessonFilm | undefined {
  return lessonFilms[id]
}

export function ReaderFilm({ film }: { film: LessonFilm }) {
  return (
    <section className="lesson-film" id="video" aria-labelledby="lesson-film-title">
      <div className="reader-moment"><span>Watch</span><h2 id="lesson-film-title">{film.title}</h2></div>
      <figure>
        <video controls playsInline preload="none" poster={film.poster} aria-label={film.title} aria-describedby="lesson-film-description">
          <source src={film.src} type="video/mp4" />
          {film.captions && <track kind="captions" src={film.captions} srcLang="en" label="English" />}
          <a href={film.src}>Open the lesson video</a>
        </video>
        <figcaption><span>{film.caption}</span><span id="lesson-film-description">{film.description}</span></figcaption>
      </figure>
    </section>
  )
}
