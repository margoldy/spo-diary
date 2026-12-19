export default function MascotEmpty({ mascot, children }) {
  return (
    <div className="mascot-empty">
      <img src={`/mascots/${mascot}.webp`} width="124" height="124" alt="" />
      <div className="mascot-empty-text">{children}</div>
    </div>
  );
}
