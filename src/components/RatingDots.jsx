function RatingDots({ value, max = 5 }) {
  return (
    <span className="rating-dots" aria-label={`${value} von ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < value ? 'dot dot--filled' : 'dot'} />
      ))}
    </span>
  )
}

export default RatingDots
