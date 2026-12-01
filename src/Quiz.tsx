import { useState } from 'react'

export default function Quiz({ question, answers, correct, explanation }: {
  question: string
  answers: string[]
  correct: number
  explanation: string
}) {
  const [answer, setAnswer] = useState<number>()
  return <fieldset className="panel quiz">
    <legend>{question}</legend>
    {answers.map((choice, index) => <button key={choice} aria-pressed={answer === index}
      onClick={() => setAnswer(index)}>{choice}</button>)}
    <div aria-live="polite">{answer !== undefined &&
      <p>{answer === correct ? 'Correct. ' : 'Try again. '}{explanation}</p>}</div>
  </fieldset>
}
