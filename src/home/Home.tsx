import { useEffect, useRef } from 'react'
import { findConcept, lessonLink } from '../curriculum'
import { Atlas } from './Atlas'
import { CourseIndex } from './CourseIndex'
import { Hero } from './Hero'
import { LearningLoop } from './LearningLoop'
import { MergeSortDemo } from './MergeSortDemo'
import { PacketPlayground } from './PacketPlayground'
import { RequestJourney } from './RequestJourney'
import './home.css'

export function Home({ last }: { last: string }) {
  const progress = useRef<HTMLDivElement>(null)
  const resume = findConcept(last)
  useEffect(() => {
    const update = () => {
      const distance = Math.max(1, document.documentElement.scrollHeight - innerHeight)
      if (progress.current) progress.current.style.transform = `scaleX(${scrollY / distance})`
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <div className="homepage">
      <div className="home-progress" ref={progress} aria-hidden="true" />
      <Hero />
      <section aria-label="How StackUnfold works"><div className="wrap">
        <div className="three"><p>Textbooks <span>tell you.</span></p><p>Videos <span>show you.</span></p><p>StackUnfold lets you break it.</p></div>
        <div className="facts"><div><b>12</b>subjects</div><div><b>25–35</b>minute lectures</div><div><b>1</b>lab after every lecture</div><div><b>0</b>installs</div></div>
      </div></section>
      <RequestJourney />
      <MergeSortDemo />
      <Atlas />
      <LearningLoop />
      <PacketPlayground />
      <CourseIndex />
      <section id="plans" className="home-plans"><div className="wrap">
        <div className="c"><h2>Start free.</h2></div>
        <div className="tier">
          <div><h3>Free</h3><p>Enough to feel it.</p><ul><li>Core labs</li><li>Daily Fold</li><li>Streaks and progress</li></ul></div>
          <div className="hi"><h3>Student</h3><p>To learn it properly.</p><ul><li>Every lab and path</li><li>The full Playground</li><li>All upcoming features</li></ul></div>
        </div>
      </div></section>
      <section className="end"><div className="wrap c">
        <h2>You’ve seen the layers.<br />Now open one.</h2>
        <p className="end-actions"><a className="btn" href="#lab">Start your first lab</a><a className="lnk" href="#atlas">Explore the Atlas</a></p>
        {resume && <p><a className="lnk" href={lessonLink(resume)}>Continue reading · {resume.title} ↗</a></p>}
      </div></section>
    </div>
  )
}
