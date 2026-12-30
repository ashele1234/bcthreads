export default function Loader() {
  return (
    <div className="loader" aria-hidden>
      {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ top: `${i * 10}%` }} />)}
      <b>
        {Array.from("BC THREADS", (c, i) => (
          <span key={i} data-c={c} style={{ animationDelay: i ? `${40 + i * 35}ms` : "40ms, 300ms" }}>{c === " " ? "\u00a0" : c}</span>
        ))}
      </b>
      <u />
    </div>
  );
}
