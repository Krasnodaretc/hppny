/**
 * Живой фон: несколько мягких цветных свечений, которые медленно дрейфуют
 * друг относительно друга, и виньетка поверх. Мягкость даёт сам радиальный
 * градиент, без filter: blur — на телефоне это заметно дешевле.
 */
export function Backdrop() {
  return (
    <div className="backdrop" data-testid="backdrop" aria-hidden="true">
      <span className="backdrop__glow backdrop__glow--gold" />
      <span className="backdrop__glow backdrop__glow--pine" />
      <span className="backdrop__glow backdrop__glow--berry" />
      <span className="backdrop__glow backdrop__glow--frost" />
      <span className="backdrop__vignette" />
    </div>
  )
}
